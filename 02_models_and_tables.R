#!/usr/bin/env Rscript
# =============================================================================
# 02_models_and_tables.R
# Convergence regionale et effets de debordement dans l'Union europeenne
# Etape 2 : modeles non spatiaux a effets fixes, tests LM robustes de
#            Debarsy & Ertur (2010), modeles spatiaux de panel (SAR, SEM, SDM,
#            SDEM, SARAR/SARMA, Manski/GNS) + SLX, effets directs, indirects
#            et totaux simules, vitesse de convergence et demi-vie, tests de
#            modeles emboites (LR et Wald), robustesse, exports CSV/LaTeX.
#
# Prerequis : avoir execute 01_data_and_eda.R (panel.rds, weights.rds, meta.rds).
# Execution :  Rscript 02_models_and_tables.R   (ou source("02_models_and_tables.R"))
# Sorties   :  outputs/tables/08_... a 15_... (CSV + LaTeX), fig07, sessionInfo_02.txt
#
# Conventions de notation (celles du sujet) :
#   rho    = coefficient de W y (retard spatial)   -> splm le nomme "lambda"
#   lambda = coefficient de W u (erreur spatiale)  -> splm le nomme "rho"
#   beta_k = coefficient de X_k ; theta_k = coefficient de W X_k
# Dans tout le script, les noms bruts de splm sont donc renommes :
#   lambda (splm) -> rho_Wy     et     rho (splm) -> lambda_Wu
# =============================================================================

# -----------------------------------------------------------------------------
# 0. PARAMETRES GENERAUX
# -----------------------------------------------------------------------------
B_SIM       <- 2000L         # tirages MVN pour les effets (modeles principaux)
B_SIM_ROB   <- 1000L         # tirages MVN pour les robustesses
SEED        <- 20261219L     # graine (memes tirages pour tous les modeles)
ALPHA       <- 0.05
CI_Z        <- qnorm(0.975)
X_VARS      <- c("lny0", "inv", "pop", "edu", "rd")
W_TERMS     <- paste0("W_", X_VARS)
# 27 regions capitales (une par Etat membre, codes NUTS 2024)
CAPITALS    <- c("BE10", "BG41", "CZ01", "DK01", "DE30", "EE00", "IE06", "EL30",
                 "ES30", "FR10", "HR05", "ITI4", "CY00", "LV00", "LT01", "LU00",
                 "HU11", "MT00", "NL32", "AT13", "PL91", "PT1A", "RO32", "SI04",
                 "SK01", "FI1B", "SE11")

# -----------------------------------------------------------------------------
# 0.1 Racine du projet et arborescence
# -----------------------------------------------------------------------------
script_arg <- grep("^--file=", commandArgs(trailingOnly = FALSE), value = TRUE)
ROOT <- if (length(script_arg) > 0) {
  dirname(normalizePath(sub("^--file=", "", script_arg[1]), winslash = "/"))
} else normalizePath(getwd(), winslash = "/")
# Si le script est source() depuis un autre fichier (ex. lanceur), on retombe
# sur le repertoire de travail courant.
if (!file.exists(file.path(ROOT, "02_models_and_tables.R")))
  ROOT <- normalizePath(getwd(), winslash = "/")
message("Repertoire de travail (racine du projet) : ", ROOT)

dir_proc <- file.path(ROOT, "data", "processed")
dir_tab  <- file.path(ROOT, "outputs", "tables")
dir_fig  <- file.path(ROOT, "outputs", "figures")
for (d in c(dir_proc, dir_tab, dir_fig)) dir.create(d, showWarnings = FALSE, recursive = TRUE)

# -----------------------------------------------------------------------------
# 0.2 Packages
# -----------------------------------------------------------------------------
pkgs <- c("plm", "splm", "spdep", "lmtest", "sandwich", "MASS", "dplyr",
          "tidyr", "readr", "ggplot2", "patchwork")
missing_pkgs <- setdiff(pkgs, rownames(installed.packages()))
if (length(missing_pkgs) > 0) {
  message("Installation des packages manquants : ", paste(missing_pkgs, collapse = ", "))
  install.packages(missing_pkgs, repos = "https://cloud.r-project.org")
  missing_pkgs <- setdiff(pkgs, rownames(installed.packages()))
  if (length(missing_pkgs) > 0) stop("Packages introuvables apres installation : ",
                                     paste(missing_pkgs, collapse = ", "))
}
suppressPackageStartupMessages({
  for (p in pkgs) library(p, character.only = TRUE)
})
options(dplyr.summarise.inform = FALSE, stringsAsFactors = FALSE)

# -----------------------------------------------------------------------------
# 0.3 Aides de formatage et d'export LaTeX
# -----------------------------------------------------------------------------
fmt_num <- function(x, digits = 3) {
  ifelse(is.na(x), "", formatC(x, format = "f", digits = digits))
}
fmt_big <- function(x, digits = 1) {
  ifelse(is.na(x), "", formatC(x, format = "f", digits = digits, big.mark = " "))
}
fmt_p <- function(p) {
  ifelse(is.na(p), "", ifelse(p < 1e-4, formatC(p, format = "e", digits = 1),
                              formatC(p, format = "f", digits = 4)))
}
stars <- function(p) {
  ifelse(is.na(p), "", ifelse(p < 0.01, "***", ifelse(p < 0.05, "**",
         ifelse(p < 0.1, "*", ""))))
}
# Cellule LaTeX : coefficient (points de significativite) sur la 1re ligne,
# ecart-type entre parentheses sur la 2e ligne.
shortstack_cell <- function(est, se, digits, p) {
  ifelse(is.na(est), "", paste0("\\shortstack{", fmt_num(est, digits), stars(p),
         "\\\\(", fmt_num(se, digits), ")}"))
}
# Cellule LaTeX compacte : coefficient + etoiles (sans ecart-type)
cell_star <- function(est, p, digits) {
  ifelse(is.na(est), "", paste0(fmt_num(est, digits), stars(p)))
}
tex_escape <- function(x) {
  x <- as.character(x)
  x <- gsub("\\", "\\textbackslash{}", x, fixed = TRUE)
  x <- gsub("_", "\\_", x, fixed = TRUE)
  x <- gsub("%", "\\%", x, fixed = TRUE)
  x <- gsub("&", "\\&", x, fixed = TRUE)
  x <- gsub("#", "\\#", x, fixed = TRUE)
  x
}
# Ecriture d'un tableau LaTeX (booktabs). Les cellules de df sont deja
# formatees (elles peuvent contenir des macros LaTeX) ; header, s'il est
# fourni, est un vecteur de lignes completes (terminees par \\).
write_tex_table <- function(df, file, caption, label, align = NULL, size = "\\small",
                            note = NULL, colsep = NULL, header = NULL,
                            midrules = NULL, resize = FALSE,
                            comment = "02_models_and_tables.R") {
  df[] <- lapply(df, as.character)
  df[is.na(df)] <- ""
  if (is.null(align)) align <- paste0("l", paste(rep("r", ncol(df) - 1), collapse = ""))
  hdr <- if (is.null(header)) {
    paste0(paste(tex_escape(names(df)), collapse = " & "), " \\\\")
  } else header
  body <- apply(df, 1, function(r) paste(r, collapse = " & "))
  body_lines <- character(0)
  for (i in seq_len(nrow(df))) {
    body_lines <- c(body_lines, paste0(body[i], " \\\\"))
    if (!is.null(midrules) && i %in% midrules && i < nrow(df))
      body_lines <- c(body_lines, "\\midrule")
  }
  lines <- c(
    paste0("% Tableau genere par ", comment, " -- necessite \\usepackage{booktabs}",
           if (resize) " et \\usepackage{graphicx}" else ""),
    "\\begin{table}[!htbp]", "\\centering",
    paste0("\\caption{", caption, "}"),
    paste0("\\label{", label, "}"),
    size,
    if (!is.null(colsep)) paste0("\\setlength{\\tabcolsep}{", colsep, "}") else NULL,
    if (resize) "\\resizebox{\\linewidth}{!}{%" else NULL,
    paste0("\\begin{tabular}{", align, "}"),
    "\\toprule",
    hdr,
    "\\midrule",
    body_lines,
    "\\bottomrule",
    "\\end{tabular}",
    if (resize) "}" else NULL,
    if (!is.null(note)) c("\\par\\smallskip",
      paste0("\\begin{minipage}{0.95\\linewidth}\\footnotesize ", note, "\\end{minipage}")) else NULL,
    "\\end{table}"
  )
  writeLines(lines, file, useBytes = TRUE)
}
save_plot <- function(p, name, width, height) {
  ggsave(file.path(dir_fig, paste0(name, ".png")), p, width = width, height = height,
         dpi = 300, bg = "white")
  ggsave(file.path(dir_fig, paste0(name, ".pdf")), p, width = width, height = height,
         bg = "white")
  invisible(p)
}

# Libelles des parametres (notation du sujet)
PARAM_LABEL <- c(
  lambda = "rho_Wy", rho = "lambda_Wu",
  lny0 = "beta_lny0", inv = "beta_inv", pop = "beta_pop", edu = "beta_edu",
  rd = "beta_rd", hrst = "beta_hrst", post2014 = "beta_post2014",
  edu_post = "beta_edu_post",
  W_lny0 = "theta_lny0", W_inv = "theta_inv", W_pop = "theta_pop",
  W_edu = "theta_edu", W_rd = "theta_rd", W_hrst = "theta_hrst",
  W_edu_post = "theta_edu_post"
)
param_label <- function(term) {
  out <- unname(PARAM_LABEL[term])
  ifelse(is.na(out), term, out)
}
ROW_TEX <- c(
  rho_Wy = "$\\rho$ ($Wy$)", lambda_Wu = "$\\lambda$ ($Wu$)",
  beta_lny0 = "$\\ln y_0$", beta_inv = "Invest. (\\% PIB)", beta_pop = "Pop. (log)",
  beta_edu = "Educ. (\\%)", beta_rd = "R\\&D (\\% PIB)",
  theta_lny0 = "$W\\ln y_0$", theta_inv = "$W$ invest.", theta_pop = "$W$ pop.",
  theta_edu = "$W$ educ.", theta_rd = "$W$ R\\&D",
  sigma2 = "$\\sigma^2$", logLik = "LogL", AIC = "AIC", BIC = "BIC", R2 = "$R^2$"
)
MODEL_SPECS <- list(
  SAR   = list(lag = TRUE,  err = FALSE, wx = FALSE),
  SEM   = list(lag = FALSE, err = TRUE,  wx = FALSE),
  SDM   = list(lag = TRUE,  err = FALSE, wx = TRUE),
  SDEM  = list(lag = FALSE, err = TRUE,  wx = TRUE),
  SARAR = list(lag = TRUE,  err = TRUE,  wx = FALSE),
  GNS   = list(lag = TRUE,  err = TRUE,  wx = TRUE)
)
MODEL_DISP <- c(FE = "FE (M1)", SLX = "SLX", SAR = "SAR", SEM = "SEM", SDM = "SDM",
                SDEM = "SDEM", SARAR = "SARAR", GNS = "GNS")

# -----------------------------------------------------------------------------
# 0.4 Aides econometriques
# -----------------------------------------------------------------------------
# Decalage spatial W x calcule annee par annee. Le panneau est stocke en ordre
# "region majeure" (toutes les annees d'une region consecutives) et W est
# indexee dans l'ordre de `regions_used` : on reindexe donc chaque annee par
# `match(geo, regions_used)` avant le produit matriciel.
wlag_vec <- function(vec, Wm, geo, per, regions_used, pers) {
  stopifnot(length(vec) == length(geo), nrow(Wm) == length(regions_used),
            ncol(Wm) == length(regions_used))
  out <- rep(NA_real_, length(vec))
  for (tt in pers) {
    idx <- which(per == tt)
    xr <- vec[idx][match(regions_used, geo[idx])]
    if (anyNA(xr)) stop("wlag_vec : observation manquante pour la periode ", tt)
    out[idx] <- as.numeric(Wm %*% xr)[match(geo[idx], regions_used)]
  }
  out
}
# Prepare un data.frame (geo, per, g, regresseurs) : tri geo/per, verification
# de l'ordre (indispensable pour l'alignement avec W et kronecker(W, I_T)),
# puis creation des variables W_X.
prep_dat <- function(dat, xnames, Wm, regions_used, pers, wx = TRUE) {
  dat <- as.data.frame(dat)
  dat <- dat[order(dat$geo, dat$per), , drop = FALSE]
  rownames(dat) <- NULL
  stopifnot(nrow(dat) == length(regions_used) * length(pers))
  if (!identical(dat$geo, rep(regions_used, each = length(pers))) ||
      !identical(as.integer(dat$per), rep(as.integer(pers), times = length(regions_used)))) {
    stop("prep_dat : ordre geo/per inattendu (verifier regions_used et pers)")
  }
  if (wx) {
    for (v in xnames) {
      dat[[paste0("W_", v)]] <- wlag_vec(dat[[v]], Wm, dat$geo, dat$per, regions_used, pers)
    }
  }
  dat
}
# Estimation d'un modele spatial de panel avec splm::spml.
#   lag = TRUE  : terme rho * W y (splm : "lambda")
#   err = TRUE  : erreur spatiale u = lambda * W u + eps (splm : "rho", "b")
#   wx  = TRUE  : termes W X inclus dans la formule (theta)
# Les variables W_X doivent avoir ete creees par prep_dat().
fit_spml <- function(dat, xnames, Wlistw, lag = TRUE, err = FALSE, wx = FALSE,
                     LeeYu = TRUE, label = "") {
  rhs <- paste(c(xnames, if (wx) paste0("W_", xnames)), collapse = " + ")
  f <- stats::as.formula(paste("g ~", rhs), env = globalenv())
  pd <- suppressMessages(plm::pdata.frame(dat, index = c("geo", "per")))
  warns <- character(0)
  t0 <- Sys.time()
  fit <- withCallingHandlers(
    tryCatch(
      splm::spml(f, data = pd, index = c("geo", "per"), listw = Wlistw,
                 model = "within", effect = "twoways", lag = lag,
                 spatial.error = if (err) "b" else "none",
                 LeeYu = LeeYu, quiet = TRUE),
      error = function(e) structure(list(message = conditionMessage(e)), class = "spml_fail")
    ),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") }
  )
  elapsed <- as.numeric(difftime(Sys.time(), t0, units = "secs"))
  if (inherits(fit, "spml_fail")) {
    return(list(ok = FALSE, model = label, message = fit$message, warnings = warns,
                elapsed = elapsed))
  }
  cf <- coef(fit)
  vc <- vcov(fit)
  dimnames(vc) <- list(names(cf), names(cf))
  ct <- summary(fit)$CoefTable
  coefs <- data.frame(term = names(cf), estimate = unname(cf), se = unname(ct[, 2]),
                      stat = unname(ct[, 3]), p_value = unname(ct[, 4]),
                      stringsAsFactors = FALSE, row.names = NULL)
  list(ok = TRUE, model = label, fit = fit, cf = cf, vc = vc, coefs = coefs,
       warnings = warns, elapsed = elapsed, logLik_splm = fit$logLik,
       logLik_splm_ok = !err)
}
# Quasi-log-vraisemblance (QLL) calculee directement aux estimes, sur les
# donnees transformees "within" a deux dimensions (regions + annees).
#   y* = y - ybar_i - ybar_t + ybar ; X* idem
#   u  = y* - rho W y* - X* beta - W X* theta ;  eps = (I - lambda W) u
#   QLL = -n/2 (log 2pi + 1 + log sigma2) + T log|I - rho W| + T log|I - lambda W|
# avec sigma2 = mean(eps^2) (non corrigee). Pour les modeles sans erreur
# spatiale (SAR, SDM), cette QLL coincide avec logLik stocke par splm ; pour
# les modeles a erreur spatiale, le logLik stocke par splm est errone et c'est
# cette QLL qui fait reference (elle est aussi utilisee pour SLX et FE, avec
# rho = lambda = 0).
model_qll <- function(cf, dat, Wm, ev, regions_used, pers, xnames,
                      lag = FALSE, err = FALSE, wx = FALSE) {
  n <- nrow(dat); N <- length(regions_used); Tt <- length(pers)
  rho_Wy <- if (lag) unname(cf["lambda"]) else 0
  lam_Wu <- if (err) unname(cf["rho"]) else 0
  xn <- c(xnames, if (wx) paste0("W_", xnames))
  b <- cf[xn]
  wd <- function(v) v - ave(v, dat$geo, FUN = mean) - ave(v, dat$per, FUN = mean) + mean(v)
  y_t <- wd(dat$g)
  Xd <- vapply(xn, function(v) wd(dat[[v]]), numeric(n))
  if (is.null(dim(Xd))) Xd <- matrix(Xd, ncol = 1, dimnames = list(NULL, xn))
  Wy_t <- wlag_vec(y_t, Wm, dat$geo, dat$per, regions_used, pers)
  u <- y_t - rho_Wy * Wy_t - as.numeric(Xd %*% b)
  e <- if (err) u - lam_Wu * wlag_vec(u, Wm, dat$geo, dat$per, regions_used, pers) else u
  s2 <- mean(e^2)
  jac <- 0
  if (lag) jac <- jac + Tt * Re(sum(log(1 - rho_Wy * ev)))
  if (err) jac <- jac + Tt * Re(sum(log(1 - lam_Wu * ev)))
  ll <- -n / 2 * (log(2 * pi) + 1 + log(s2)) + jac
  ghat <- rho_Wy * Wy_t + as.numeric(Xd %*% b)
  r2 <- suppressWarnings(cor(y_t, ghat)^2)
  k <- length(cf) + 1L   # +1 pour sigma^2
  list(logLik = ll, sigma2 = s2, r2 = r2, k = k, AIC = -2 * ll + 2 * k,
       BIC = -2 * ll + k * log(n), rho_Wy = rho_Wy, lambda_Wu = lam_Wu,
       n_obs = n, N = N, Tt = Tt)
}
# Effets directs, indirects et totaux simules (B tirages MVN des coefficients).
#   S_k(W) = (I - rho W)^-1 (beta_k I + theta_k W)
#   Direct_k   = (1/N) [ beta_k tr(S) + theta_k tr(SW) ]
#   Total_k    = (beta_k + theta_k) / (1 - rho)   (car W * 1 = 1)
#   Indirect_k = Total_k - Direct_k
# tr(S) = somme_j 1/(1 - rho ev_j), tr(SW) = somme_j ev_j/(1 - rho ev_j).
# Pour SEM/SDEM (rho = 0) : S = I, Direct = beta_k, Total = beta_k + theta_k.
# Pour SLX (rho = 0, pas d'erreur) : Direct = beta_k, Indirect = theta_k.
# Pour SARAR/GNS, la dependance d'erreur (lambda) n'entre pas dans les effets
# de X (effets de forme reduite conditionnels a X).
sim_effects <- function(cf, vc, xnames, lag, err, wx, Wm, ev, N, B = 2000,
                        seed = 20261219L, horizon = 1) {
  set.seed(seed)
  vc <- (vc + t(vc)) / 2
  draws <- MASS::mvrnorm(n = B, mu = cf, Sigma = vc)
  if (is.null(dim(draws))) draws <- matrix(draws, nrow = 1)
  rho_d <- if (lag) draws[, "lambda"] else rep(0, nrow(draws))
  keep <- if (lag) abs(rho_d) < 0.999 else rep(TRUE, nrow(draws))
  draws <- draws[keep, , drop = FALSE]
  rho_d <- rho_d[keep]
  Bd <- nrow(draws)
  M <- 1 / (1 - tcrossprod(rho_d, ev))       # Bd x N complexe
  trS <- Re(rowSums(M))
  trSW <- Re(as.numeric(M %*% ev))
  tot_fac <- 1 / (1 - rho_d)
  res <- list(); conv <- NULL
  for (k in xnames) {
    bk <- draws[, k]
    tk <- if (wx) draws[, paste0("W_", k)] else rep(0, Bd)
    dir_d <- (bk * trS + tk * trSW) / N
    tot_d <- (bk + tk) * tot_fac
    ind_d <- tot_d - dir_d
    ind_d[abs(ind_d) < 1e-12] <- 0   # zeros exacts (FE, SEM) sans bruit d'arrondi
    for (ef in c("direct", "indirect", "total")) {
      v <- switch(ef, direct = dir_d, indirect = ind_d, total = tot_d)
      res[[length(res) + 1L]] <- data.frame(
        variable = k, effect = ef, est = mean(v), se = sd(v),
        ci_lo = unname(quantile(v, 0.025)), ci_hi = unname(quantile(v, 0.975)),
        n_draws = Bd, stringsAsFactors = FALSE)
    }
    if (k == xnames[1]) {
      g <- 1 + horizon * dir_d
      ok <- is.finite(g) & g > 0
      b_d <- -log(g[ok]) / horizon
      hl_d <- log(2) / b_d
      conv <- data.frame(
        variable = k, direct_mean = mean(dir_d), direct_se = sd(dir_d),
        b_mean = mean(b_d), b_se = sd(b_d),
        half_life_mean = mean(hl_d), half_life_se = sd(hl_d),
        n_draws = sum(ok), stringsAsFactors = FALSE)
    }
  }
  list(effects = do.call(rbind, res), convergence = conv, n_draws = Bd,
       bad_draws = sum(!keep))
}
# Transforme un ajustement plm (FE ou SLX) au meme format que fit_spml + QLL + effets
make_plm_res <- function(model_key, cf, vc, dat, Wm, ev, regions_used, pers, xnames,
                         wx = FALSE, B = 2000, seed = 20261219L, horizon = 1) {
  cf <- cf[!is.na(cf)]
  vc <- vc[names(cf), names(cf), drop = FALSE]
  se <- sqrt(diag(vc)); names(se) <- names(cf)
  stat <- cf / se
  coefs <- data.frame(term = names(cf), estimate = unname(cf), se = unname(se),
                      stat = unname(stat), p_value = unname(2 * pnorm(-abs(stat))),
                      stringsAsFactors = FALSE, row.names = NULL)
  st <- model_qll(cf, dat, Wm, ev, regions_used, pers, xnames, lag = FALSE,
                  err = FALSE, wx = wx)
  eff <- sim_effects(cf, vc, xnames, lag = FALSE, err = FALSE, wx = wx, Wm, ev,
                     N = length(regions_used), B = B, seed = seed, horizon = horizon)
  list(ok = TRUE, model = model_key, cf = cf, vc = vc, coefs = coefs, stats = st,
       eff = eff, warnings = character(0), elapsed = 0, dat = dat,
       spec = list(lag = FALSE, err = FALSE, wx = wx),
       logLik_splm = NULL, logLik_splm_ok = FALSE)
}
# Estime un jeu de modeles spatiaux sur un echantillon donne.
estimate_all <- function(dat, xnames, Wm, regions_used, pers, Wlistw = NULL,
                         models = names(MODEL_SPECS), B = B_SIM, horizon = 1,
                         seed = SEED, LeeYu = TRUE, verbose = TRUE) {
  dat <- prep_dat(dat, xnames, Wm, regions_used, pers, wx = TRUE)
  if (is.null(Wlistw)) Wlistw <- spdep::mat2listw(Wm, style = "W")
  ev <- eigen(Wm, only.values = TRUE)$values
  out <- list()
  for (nm in models) {
    sp <- MODEL_SPECS[[nm]]
    res <- fit_spml(dat, xnames, Wlistw, lag = sp$lag, err = sp$err, wx = sp$wx,
                    LeeYu = LeeYu, label = nm)
    if (res$ok) {
      res$stats <- model_qll(res$cf, dat, Wm, ev, regions_used, pers, xnames,
                             lag = sp$lag, err = sp$err, wx = sp$wx)
      res$eff <- sim_effects(res$cf, res$vc, xnames, lag = sp$lag, err = sp$err,
                             wx = sp$wx, Wm = Wm, ev = ev, N = length(regions_used),
                             B = B, seed = seed, horizon = horizon)
      res$spec <- sp
      res$dat <- dat
    }
    out[[nm]] <- res
    if (verbose) {
      if (res$ok) {
        message(sprintf("  %-5s : rho_Wy=%s lambda_Wu=%s  LL=%.2f  AIC=%.1f  (%.1f s, %d avert.)",
          nm,
          ifelse(sp$lag, sprintf("%.3f", res$stats$rho_Wy), "  -  "),
          ifelse(sp$err, sprintf("%.3f", res$stats$lambda_Wu), "  -  "),
          res$stats$logLik, res$stats$AIC, res$elapsed, length(res$warnings)))
      } else {
        message(sprintf("  %-5s : ECHEC - %s", nm, res$message))
      }
    }
  }
  attr(out, "dat") <- dat
  attr(out, "ev") <- ev
  out
}
# Ligne de synthese (une specification x un modele) pour les tables de robustesse
fit_row_blank <- function() {
  data.frame(ok = FALSE, N = NA_integer_, T = NA_integer_, n_obs = NA_integer_,
    rho_Wy = NA_real_, se_rho_Wy = NA_real_, p_rho_Wy = NA_real_,
    lambda_Wu = NA_real_, se_lambda_Wu = NA_real_, p_lambda_Wu = NA_real_,
    beta_lny0 = NA_real_, se_lny0 = NA_real_, p_lny0 = NA_real_,
    beta_inv = NA_real_, beta_pop = NA_real_, beta_edu = NA_real_, beta_X5 = NA_real_,
    var_X5 = NA_character_, theta_lny0 = NA_real_, theta_X5 = NA_real_,
    direct_lny0 = NA_real_, direct_inv = NA_real_, direct_pop = NA_real_,
    direct_edu = NA_real_, direct_X5 = NA_real_, indirect_lny0 = NA_real_,
    total_lny0 = NA_real_, total_inv = NA_real_, total_edu = NA_real_,
    total_X5 = NA_real_, b_pct = NA_real_, b_pct_se = NA_real_,
    half_life = NA_real_, half_life_se = NA_real_, logLik = NA_real_,
    AIC = NA_real_, BIC = NA_real_, r2 = NA_real_, n_warnings = NA_integer_,
    elapsed_sec = NA_real_, stringsAsFactors = FALSE)
}
summarise_fit <- function(res, xnames, regions_used, pers, var_X5 = "rd") {
  if (!isTRUE(res$ok)) return(fit_row_blank())
  nms <- names(res$cf)
  gv <- function(nm) if (nm %in% nms) unname(res$cf[nm]) else NA_real_
  gs <- function(nm) if (nm %in% nms) unname(sqrt(res$vc[nm, nm])) else NA_real_
  gp <- function(nm) { s <- gs(nm); if (is.na(s)) NA_real_ else 2 * pnorm(-abs(gv(nm) / s)) }
  ef <- res$eff$effects; cv <- res$eff$convergence
  ge <- function(v, e) { z <- ef$est[ef$variable == v & ef$effect == e]; if (length(z) == 1L) z else NA_real_ }
  x1 <- xnames[1]; x2 <- xnames[2]; x3 <- xnames[3]; x4 <- xnames[4]; x5 <- xnames[5]
  data.frame(
    ok = TRUE, N = length(regions_used), T = length(pers), n_obs = res$stats$n_obs,
    rho_Wy = if (isTRUE(res$spec$lag)) res$stats$rho_Wy else NA_real_,
    se_rho_Wy = if (isTRUE(res$spec$lag)) gs("lambda") else NA_real_,
    p_rho_Wy = if (isTRUE(res$spec$lag)) gp("lambda") else NA_real_,
    lambda_Wu = if (isTRUE(res$spec$err)) res$stats$lambda_Wu else NA_real_,
    se_lambda_Wu = if (isTRUE(res$spec$err)) gs("rho") else NA_real_,
    p_lambda_Wu = if (isTRUE(res$spec$err)) gp("rho") else NA_real_,
    beta_lny0 = gv(x1), se_lny0 = gs(x1), p_lny0 = gp(x1),
    beta_inv = gv(x2), beta_pop = gv(x3), beta_edu = gv(x4), beta_X5 = gv(x5),
    var_X5 = var_X5, theta_lny0 = gv(paste0("W_", x1)), theta_X5 = gv(paste0("W_", x5)),
    direct_lny0 = ge(x1, "direct"), direct_inv = ge(x2, "direct"), direct_pop = ge(x3, "direct"),
    direct_edu = ge(x4, "direct"), direct_X5 = ge(x5, "direct"),
    indirect_lny0 = ge(x1, "indirect"), total_lny0 = ge(x1, "total"),
    total_inv = ge(x2, "total"), total_edu = ge(x4, "total"), total_X5 = ge(x5, "total"),
    b_pct = 100 * cv$b_mean, b_pct_se = 100 * cv$b_se,
    half_life = cv$half_life_mean, half_life_se = cv$half_life_se,
    logLik = res$stats$logLik, AIC = res$stats$AIC, BIC = res$stats$BIC, r2 = res$stats$r2,
    n_warnings = length(res$warnings), elapsed_sec = res$elapsed,
    stringsAsFactors = FALSE)
}

# =============================================================================
# 1. CHARGEMENT ET VERIFICATION DES DONNEES DE L'ETAPE 1
# =============================================================================
message("\n== 1. Chargement des donnees de l'etape 1 ==")
for (f in c("panel.rds", "weights.rds", "meta.rds")) {
  if (!file.exists(file.path(dir_proc, f)))
    stop("Fichier manquant : ", file.path(dir_proc, f), " -- executez d'abord 01_data_and_eda.R")
}
panel <- readRDS(file.path(dir_proc, "panel.rds"))
wobj  <- readRDS(file.path(dir_proc, "weights.rds"))
meta  <- readRDS(file.path(dir_proc, "meta.rds"))
regions <- meta$regions
years   <- as.integer(meta$years)
N  <- length(regions)
Tt <- length(years)
NT <- N * Tt

stopifnot(identical(panel$geo, rep(regions, each = Tt)),
          identical(as.integer(panel$year), rep(years, times = N)),
          !anyNA(panel[, c("g", "lny0", "inv", "pop", "edu", "rd", "hrst")]),
          identical(regions, sort(regions)))
Wm5 <- spdep::listw2mat(wobj$listw$W5)
stopifnot(identical(rownames(Wm5), regions), identical(colnames(Wm5), regions),
          max(abs(rowSums(Wm5) - 1)) < 1e-10, max(abs(diag(Wm5))) == 0)
get_listw <- function(k) {
  nm <- paste0("W", k)
  if (!nm %in% names(wobj$listw))
    stop("Matrice ", nm, " absente de weights.rds : relancez 01_data_and_eda.R")
  wobj$listw[[nm]]
}
for (k in setdiff(c(4L, 6L, 10L), 5L)) {
  Wk <- spdep::listw2mat(get_listw(k))
  stopifnot(identical(rownames(Wk), regions), identical(colnames(Wk), regions),
            max(abs(rowSums(Wk) - 1)) < 1e-10)
  rm(Wk)
}
ev5 <- eigen(Wm5, only.values = TRUE)$values
message(sprintf("  Panel : N = %d regions, T = %d annees, NT = %d observations", N, Tt, NT))
message(sprintf("  W5 : k = 5 plus proches voisins, valeurs propres complexes = %s, partie reelle max = %.4f",
                any(abs(Im(ev5)) > 1e-10), max(Re(ev5))))

# Base de travail : geo, per, g, regresseurs (et hrst, post2014 pour les robustesses)
panel_base <- data.frame(geo = panel$geo, per = as.integer(panel$year), g = panel$g,
  lny0 = panel$lny0, inv = panel$inv, pop = panel$pop, edu = panel$edu, rd = panel$rd,
  hrst = panel$hrst, post2014 = as.integer(panel$post2014), stringsAsFactors = FALSE)
dat_main <- prep_dat(panel_base, X_VARS, Wm5, regions, years, wx = TRUE)
stopifnot(identical(dat_main$geo, rep(regions, each = Tt)),
          identical(dat_main$per, rep(years, times = N)))

# Verification numerique de la formule des effets (trace par valeurs propres
# vs inversion matricielle explicite) avant toute simulation.
if (TRUE) {
  rho_t <- 0.4; bk_t <- 0.1; tk_t <- 0.05
  S_t <- solve(diag(N) - rho_t * Wm5)
  Sk_t <- S_t %*% (bk_t * diag(N) + tk_t * Wm5)
  d_mat <- mean(diag(Sk_t))
  t_mat <- mean(rowSums(Sk_t))
  M_t <- 1 / (1 - rho_t * ev5)
  d_eig <- (bk_t * Re(sum(M_t)) + tk_t * Re(sum(M_t * ev5))) / N
  t_eig <- (bk_t + tk_t) / (1 - rho_t)
  stopifnot(abs(d_mat - d_eig) < 1e-10, abs(t_mat - t_eig) < 1e-10)
  message(sprintf("  Verification de la formule des effets (rho = 0,4) : direct %.8f / %.8f ; total %.8f / %.8f",
                  d_mat, d_eig, t_mat, t_eig))
  rm(S_t, Sk_t)
}

# =============================================================================
# 2. MODELES NON SPATIAUX A EFFETS FIXES (plm)
# =============================================================================
message("\n== 2. Modeles non spatiaux a effets fixes (within, twoways) ==")
pd_main <- plm::pdata.frame(dat_main, index = c("geo", "per"))
stopifnot(identical(levels(pd_main$geo), regions),
          identical(as.character(pd_main$geo), rep(regions, each = Tt)),
          identical(as.integer(as.character(pd_main$per)), rep(years, times = N)))
f_abs  <- g ~ lny0
f_cond <- g ~ lny0 + inv + pop + edu + rd
f_slx  <- g ~ lny0 + inv + pop + edu + rd + W_lny0 + W_inv + W_pop + W_edu + W_rd
fe_abs  <- plm::plm(f_abs,  data = pd_main, model = "within", effect = "twoways")
fe_cond <- plm::plm(f_cond, data = pd_main, model = "within", effect = "twoways")
slx_fit <- plm::plm(f_slx,  data = pd_main, model = "within", effect = "twoways")
# Alignement des lignes du model.matrix avec l'ordre region-majeure (necessaire
# pour slmtest qui applique kronecker(W, I_T)).
expected_rn <- paste0(rep(regions, each = Tt), "-", rep(years, times = N))
stopifnot(identical(rownames(model.matrix(fe_cond)), expected_rn),
          identical(rownames(model.matrix(fe_abs)), expected_rn),
          identical(rownames(model.matrix(slx_fit)), expected_rn))

plm_coef_table <- function(m, label) {
  cls <- summary(m)$coefficients
  vc_cl <- plm::vcovHC(m, method = "arellano", type = "HC1", cluster = "group")
  cl <- lmtest::coeftest(m, vcov = vc_cl)
  data.frame(model = label, term = rownames(cls),
             estimate = unname(cls[, 1]), se_classical = unname(cls[, 2]),
             t_classical = unname(cls[, 3]), p_classical = unname(cls[, 4]),
             se_cluster = unname(cl[, 2]), t_cluster = unname(cl[, 3]),
             p_cluster = unname(cl[, 4]), stringsAsFactors = FALSE, row.names = NULL)
}
coefs_fe <- rbind(plm_coef_table(fe_abs, "FE absolue"),
                  plm_coef_table(fe_cond, "FE conditionnelle"))
readr::write_excel_csv(coefs_fe, file.path(dir_tab, "08_non_spatial_fe.csv"))

# Objets "pseudo-resultats" (meme format que les modeles spatiaux) pour la QLL,
# les effets et la vitesse de convergence. Pour SLX, les ecarts-types utilises
# sont ceux du vcov robuste (Arellano, cluster par region).
res_fe_abs  <- make_plm_res("FE_abs", coef(fe_abs), vcov(fe_abs), dat_main, Wm5, ev5,
                            regions, years, xnames = "lny0", wx = FALSE,
                            B = B_SIM, seed = SEED)
res_fe_cond <- make_plm_res("FE", coef(fe_cond), vcov(fe_cond), dat_main, Wm5, ev5,
                            regions, years, xnames = X_VARS, wx = FALSE,
                            B = B_SIM, seed = SEED)
vc_slx <- plm::vcovHC(slx_fit, method = "arellano", type = "HC1", cluster = "group")
res_slx <- make_plm_res("SLX", coef(slx_fit), vc_slx, dat_main, Wm5, ev5,
                        regions, years, xnames = X_VARS, wx = TRUE,
                        B = B_SIM, seed = SEED)

fe_fstat <- function(m) {
  fs <- summary(m)$fstatistic
  c(stat = unname(fs$statistic), df1 = unname(fs$parameter[1]),
    df2 = unname(fs$parameter[2]), p = unname(fs$p.value))
}
fe_one_stats <- function(label, m, res) {
  fs <- fe_fstat(m); cv <- res$eff$convergence; st <- res$stats
  data.frame(model = label, N = N, T = Tt, n_obs = nrow(dat_main),
             r2_within = unname(summary(m)$r.squared["rsq"]),
             F_stat = fs["stat"], F_df1 = fs["df1"], F_df2 = fs["df2"], F_p = fs["p"],
             sigma2 = st$sigma2, logLik_qll = st$logLik, AIC = st$AIC, BIC = st$BIC,
             b_pct = 100 * cv$b_mean, b_pct_se = 100 * cv$b_se,
             half_life = cv$half_life_mean, half_life_se = cv$half_life_se,
             stringsAsFactors = FALSE, row.names = NULL)
}
fe_stats <- rbind(fe_one_stats("FE absolue", fe_abs, res_fe_abs),
                  fe_one_stats("FE conditionnelle", fe_cond, res_fe_cond))
readr::write_excel_csv(fe_stats, file.path(dir_tab, "08_non_spatial_fe_stats.csv"))

# --- Tableau LaTeX 08 : coefficients (ecarts-types robustes entre parentheses)
fe_cell <- function(mn, term, digits) {
  z <- coefs_fe[coefs_fe$model == mn & coefs_fe$term == term, , drop = FALSE]
  if (nrow(z) == 0) return("")
  shortstack_cell(z$estimate, z$se_cluster, digits, z$p_cluster)
}
fe_rows_def <- list(
  list(lab = ROW_TEX[["beta_lny0"]], term = "lny0", dig = 4),
  list(lab = ROW_TEX[["beta_inv"]],  term = "inv",  dig = 5),
  list(lab = ROW_TEX[["beta_pop"]],  term = "pop",  dig = 4),
  list(lab = ROW_TEX[["beta_edu"]],  term = "edu",  dig = 5),
  list(lab = ROW_TEX[["beta_rd"]],   term = "rd",   dig = 5)
)
fe_tex <- as.data.frame(rbind(
  do.call(rbind, lapply(fe_rows_def, function(r) {
    c(r$lab, fe_cell("FE absolue", r$term, r$dig),
      fe_cell("FE conditionnelle", r$term, r$dig))
  })),
  c("$N$", fmt_num(fe_stats$N[1], 0), fmt_num(fe_stats$N[2], 0)),
  c("$T$", fmt_num(fe_stats$T[1], 0), fmt_num(fe_stats$T[2], 0)),
  c("$R^2$ (within)", fmt_num(fe_stats$r2_within[1], 3), fmt_num(fe_stats$r2_within[2], 3)),
  c("$F$", paste0(fmt_num(fe_stats$F_stat[1], 2), " (", fe_stats$F_df1[1], "; ",
                  fe_stats$F_df2[1], ")"),
            paste0(fmt_num(fe_stats$F_stat[2], 2), " (", fe_stats$F_df1[2], "; ",
                  fe_stats$F_df2[2], ")")),
  c("$\\sigma^2$", fmt_num(fe_stats$sigma2[1], 5), fmt_num(fe_stats$sigma2[2], 5)),
  c("$b$ (\\%/an)", fmt_num(fe_stats$b_pct[1], 2), fmt_num(fe_stats$b_pct[2], 2)),
  c("Demi-vie (ans)", fmt_num(fe_stats$half_life[1], 1), fmt_num(fe_stats$half_life[2], 1))
), stringsAsFactors = FALSE)
names(fe_tex) <- c("Parametre", "FE absolue", "FE conditionnelle (M1)")
write_tex_table(fe_tex, file.path(dir_tab, "08_non_spatial_fe.tex"),
  caption = "Modeles non spatiaux a effets fixes (panel within a deux dimensions, 2001-2021).",
  label = "tab:fe_nonspatial", align = "lrr", size = "\\small",
  midrules = 5,
  note = paste0("Ecart-type robuste a l'heteroscedasticite et a l'autocorrelation intra-regionale ",
    "(Arellano, HC1, cluster par region) entre parentheses ; *** p<0,01, ** p<0,05, * p<0,1. ",
    "Les ecarts-types classiques figurent dans le CSV. $F$ : test de significativite jointe des ",
    "coefficients within (ddl entre parentheses). $b = -\\ln(1 + \\beta_{\\ln y_0})$ : vitesse de ",
    "convergence annuelle (\\%/an) ; demi-vie $= \\ln 2 / b$. FE absolue : sans variables de controle."))
print(as.data.frame(coefs_fe[, c("model", "term", "estimate", "se_classical", "se_cluster",
                                 "p_cluster")]), digits = 3, row.names = FALSE)

# =============================================================================
# 3. TESTS LM DE DEPENDANCE SPATIALE (DEBARSY & ERTUR, 2010)
# =============================================================================
message("\n== 3. Tests LM robustes de dependance spatiale (slmtest, within twoways) ==")
lm_codes <- c(
  lml  = "LM-lag (H0 : rho = 0)",
  lme  = "LM-err (H0 : lambda = 0)",
  rlml = "LM-lag robuste (H0 : rho = 0 | lambda)",
  rlme = "LM-err robuste (H0 : lambda = 0 | rho)")
lm_models <- list("FE absolue" = fe_abs, "FE conditionnelle" = fe_cond)
lm_tests <- list()
for (mn in names(lm_models)) {
  m <- lm_models[[mn]]
  for (code in names(lm_codes)) {
    r <- splm::slmtest(m, wobj$listw$W5, test = code)
    lm_tests[[length(lm_tests) + 1L]] <- data.frame(
      model = mn, test_code = code, test = unname(lm_codes[[code]]),
      statistic = unname(r$statistic),
      df = if (is.null(r$parameter)) 1 else unname(r$parameter),
      p_value = unname(r$p.value), stringsAsFactors = FALSE)
  }
}
lm_tests <- do.call(rbind, lm_tests)
lm_tests$signif <- stars(lm_tests$p_value)
readr::write_excel_csv(lm_tests, file.path(dir_tab, "09_lm_tests.csv"))
lm_tex <- data.frame(
  Modele = lm_tests$model, Test = lm_tests$test,
  Statistique = fmt_num(lm_tests$statistic, 2), ddl = fmt_num(lm_tests$df, 0),
  `p-value` = fmt_p(lm_tests$p_value), ` ` = lm_tests$signif,
  check.names = FALSE, stringsAsFactors = FALSE)
write_tex_table(lm_tex[, c("Modele", "Test", "Statistique", "ddl", "p-value")],
  file.path(dir_tab, "09_lm_tests.tex"),
  caption = "Tests de multiplicateurs de Lagrange de dependance spatiale (Debarsy et Ertur, 2010).",
  label = "tab:lm_tests", align = "llrrr", size = "\\small",
  note = paste0("Tests sur le modele within a deux dimensions ; matrice $W$ k = 5. ",
    "$\\rho$ : coefficient de $Wy$ ; $\\lambda$ : coefficient de $Wu$. ",
    "Les statistiques suivent un $\\chi^2$ a 1 degre de liberte sous $H_0$. ",
    "Lecture : si le LM-lag robuste est significatif et le LM-err robuste non significatif, ",
    "la specification pointe vers un retard spatial (SAR/SDM) ; inversement vers une erreur ",
    "spatiale (SEM/SDEM) ; si les deux sont significatifs, le modele general (GNS) est indique."))
print(as.data.frame(lm_tests[, c("model", "test_code", "statistic", "p_value")]),
      digits = 4, row.names = FALSE)
lm_main <- lm_tests[lm_tests$model == "FE conditionnelle", ]
sig_lag <- lm_main$p_value[lm_main$test_code == "rlml"] < ALPHA
sig_err <- lm_main$p_value[lm_main$test_code == "rlme"] < ALPHA
message(sprintf("  Lecture (FE conditionnelle, 5%%) : LM-lag robuste significatif = %s ; LM-err robuste significatif = %s",
                sig_lag, sig_err))

# =============================================================================
# 4. MODELES SPATIAUX DE PANEL (splm::spml, within twoways, LeeYu = TRUE)
# =============================================================================
message("\n== 4. Estimation des 6 modeles spatiaux de panel (W k = 5) ==")
W5_lw <- wobj$listw$W5
sp_main <- estimate_all(panel_base, X_VARS, Wm5, regions, years, Wlistw = W5_lw,
                        models = names(MODEL_SPECS), B = B_SIM, horizon = 1,
                        seed = SEED, LeeYu = TRUE, verbose = TRUE)

# Verification : pour SAR et SDM (sans erreur spatiale), la QLL propre doit
# coincider avec le logLik stocke par splm.
for (nm in c("SAR", "SDM")) {
  if (isTRUE(sp_main[[nm]]$ok)) {
    d_ll <- sp_main[[nm]]$stats$logLik - as.numeric(sp_main[[nm]]$logLik_splm)
    message(sprintf("  Verification QLL %s : QLL propre - logLik splm = %.4f", nm, d_ll))
    if (abs(d_ll) > 0.05) warning("Ecart QLL propre / logLik splm pour ", nm, " : ", d_ll)
  }
}

# --- Coefficients (format long)
sp_coefs <- dplyr::bind_rows(lapply(names(sp_main), function(nm) {
  r <- sp_main[[nm]]
  if (!isTRUE(r$ok)) return(NULL)
  d <- r$coefs
  d$model <- nm
  d$parametre <- param_label(d$term)
  d$signif <- stars(d$p_value)
  d[, c("model", "term", "parametre", "estimate", "se", "stat", "p_value", "signif")]
}))
readr::write_excel_csv(sp_coefs, file.path(dir_tab, "10_spatial_coefs.csv"))

# --- Statistiques d'ajustement
sp_stats <- dplyr::bind_rows(lapply(names(sp_main), function(nm) {
  r <- sp_main[[nm]]
  if (!isTRUE(r$ok)) {
    return(data.frame(model = nm, ok = FALSE, N = N, T = Tt, n_obs = NT, k = NA_integer_,
      logLik = NA_real_, AIC = NA_real_, BIC = NA_real_, r2 = NA_real_,
      sigma2_qll = NA_real_, sigma2_splm = NA_real_, rho_Wy = NA_real_,
      lambda_Wu = NA_real_, logLik_splm = NA_real_, ecart_logLik_splm = NA_real_,
      n_warnings = NA_integer_, elapsed_sec = NA_real_, stringsAsFactors = FALSE))
  }
  st <- r$stats
  data.frame(model = nm, ok = TRUE, N = st$N, T = st$Tt, n_obs = st$n_obs, k = st$k,
    logLik = st$logLik, AIC = st$AIC, BIC = st$BIC, r2 = st$r2,
    sigma2_qll = st$sigma2, sigma2_splm = unname(r$fit$sigma2),
    rho_Wy = st$rho_Wy, lambda_Wu = st$lambda_Wu,
    logLik_splm = if (r$logLik_splm_ok) as.numeric(r$logLik_splm) else NA_real_,
    ecart_logLik_splm = if (r$logLik_splm_ok) st$logLik - as.numeric(r$logLik_splm) else NA_real_,
    n_warnings = length(r$warnings), elapsed_sec = round(r$elapsed, 2),
    stringsAsFactors = FALSE)
}))
readr::write_excel_csv(sp_stats, file.path(dir_tab, "10_spatial_stats.csv"))

# --- Tableau LaTeX 10 : coefficients des modeles spatiaux (+ SLX), en colonnes
wide_models <- c("SLX", "SAR", "SEM", "SDM", "SDEM", "SARAR", "GNS")
all_mods_wide <- c(list(SLX = res_slx), sp_main)
wide_cell <- function(res, raw, digits) {
  if (is.null(res) || !isTRUE(res$ok)) return("")
  z <- res$coefs[res$coefs$term == raw, , drop = FALSE]
  if (nrow(z) == 0) return("")
  shortstack_cell(z$estimate, z$se, digits, z$p_value)
}
wide_defs <- list(
  list(key = "rho_Wy", raw = "lambda", dig = 3),
  list(key = "lambda_Wu", raw = "rho", dig = 3),
  list(key = "beta_lny0", raw = "lny0", dig = 4),
  list(key = "beta_inv", raw = "inv", dig = 5),
  list(key = "beta_pop", raw = "pop", dig = 4),
  list(key = "beta_edu", raw = "edu", dig = 5),
  list(key = "beta_rd", raw = "rd", dig = 5),
  list(key = "theta_lny0", raw = "W_lny0", dig = 4),
  list(key = "theta_inv", raw = "W_inv", dig = 5),
  list(key = "theta_pop", raw = "W_pop", dig = 4),
  list(key = "theta_edu", raw = "W_edu", dig = 5),
  list(key = "theta_rd", raw = "W_rd", dig = 5)
)
wide_rows <- lapply(wide_defs, function(rd) {
  c(ROW_TEX[[rd$key]], vapply(wide_models, function(nm) wide_cell(all_mods_wide[[nm]], rd$raw, rd$dig),
                              character(1)))
})
stat_defs <- list(
  list(key = "sigma2", fun = function(st) fmt_num(st$sigma2, 5)),
  list(key = "logLik", fun = function(st) fmt_big(st$logLik, 1)),
  list(key = "AIC", fun = function(st) fmt_big(st$AIC, 1)),
  list(key = "BIC", fun = function(st) fmt_big(st$BIC, 1)),
  list(key = "R2", fun = function(st) fmt_num(st$r2, 3))
)
for (sd in stat_defs) {
  wide_rows[[length(wide_rows) + 1L]] <- c(ROW_TEX[[sd$key]],
    vapply(wide_models, function(nm) {
      r <- all_mods_wide[[nm]]
      if (is.null(r) || !isTRUE(r$ok)) "" else sd$fun(r$stats)
    }, character(1)))
}
wide_df <- as.data.frame(do.call(rbind, wide_rows), stringsAsFactors = FALSE)
names(wide_df) <- c("Parametre", wide_models)
hdr_wide <- paste0("Param\\`etre & ", paste(wide_models, collapse = " & "), " \\\\")
write_tex_table(wide_df, file.path(dir_tab, "10_spatial_coefs.tex"),
  caption = "Modeles spatiaux de panel : coefficients estimes (ecarts-types entre parentheses).",
  label = "tab:modeles_spatiaux", align = "lrrrrrrr", size = "\\scriptsize",
  colsep = "2.5pt", header = hdr_wide, midrules = c(12, 13),
  note = paste0("Effets fixes regionaux et temporels inclus (transformation within a deux dimensions) ; ",
    "panel 2001-2021, $N = 236$, $T = 21$. Erreurs standard entre parentheses ; *** p<0,01, ** p<0,05, * p<0,1. ",
    "Notation du sujet : $\\rho$ = coefficient de $Wy$ (splm : \\texttt{lambda}), $\\lambda$ = coefficient de $Wu$ ",
    "(splm : \\texttt{rho}) ; $\\theta$ = coefficients de $WX$. SARAR = SARMA (SAC) ; GNS = Manski. ",
    "Estimation par \\texttt{spml} (within twoways, \\texttt{LeeYu = TRUE} pour la variance) ; ",
    "$\\sigma^2$ = variance residuelle ML non corrigee. LogL = quasi-log-vraisemblance concentree ",
    "recalculee aux estimes pour tous les modeles (jacobien compris) ; $k$ (dans le tableau 12) inclut $\\sigma^2$. ",
    "SLX est estime par \\texttt{plm} (memes effets fixes) avec ecarts-types robustes (cluster par region)."))
print(as.data.frame(sp_stats[, c("model", "k", "logLik", "AIC", "BIC", "r2", "rho_Wy",
                                 "lambda_Wu", "sigma2_qll")]),
      digits = 4, row.names = FALSE)

# =============================================================================
# 5. EFFETS DIRECTS, INDIRECTS ET TOTAUX ; VITESSE DE CONVERGENCE ; DEMI-VIE
# =============================================================================
message("\n== 5. Effets directs, indirects et totaux (simulation MVN, B = ", B_SIM, ") ==")
res_all <- list(FE = res_fe_cond, SLX = res_slx, SAR = sp_main$SAR, SEM = sp_main$SEM,
                SDM = sp_main$SDM, SDEM = sp_main$SDEM, SARAR = sp_main$SARAR,
                GNS = sp_main$GNS)
eff_all <- dplyr::bind_rows(lapply(names(res_all), function(nm) {
  r <- res_all[[nm]]
  if (!isTRUE(r$ok)) return(NULL)
  d <- r$eff$effects
  d$model <- nm
  d[, c("model", "variable", "effect", "est", "se", "ci_lo", "ci_hi", "n_draws")]
}))
conv_all <- dplyr::bind_rows(lapply(names(res_all), function(nm) {
  r <- res_all[[nm]]
  if (!isTRUE(r$ok)) return(NULL)
  cv <- r$eff$convergence
  data.frame(model = nm, direct_lny0 = cv$direct_mean, direct_lny0_se = cv$direct_se,
             b_pct = 100 * cv$b_mean, b_pct_se = 100 * cv$b_se,
             half_life = cv$half_life_mean, half_life_se = cv$half_life_se,
             n_draws = cv$n_draws, stringsAsFactors = FALSE)
}))
readr::write_excel_csv(eff_all, file.path(dir_tab, "11_effects.csv"))
readr::write_excel_csv(conv_all, file.path(dir_tab, "11_convergence_speed.csv"))

# --- Tableau LaTeX 11 : effets (lignes = variable x effet ; colonnes = modeles)
eff_tex_models <- c("FE", "SLX", "SAR", "SEM", "SDM", "SDEM", "SARAR", "GNS")
eff_cell <- function(mn, v, e, digits) {
  z <- eff_all[eff_all$model == mn & eff_all$variable == v & eff_all$effect == e, , drop = FALSE]
  if (nrow(z) == 0) return("")
  p <- 2 * pnorm(-abs(z$est / z$se))
  if (!is.finite(p)) p <- NA_real_
  shortstack_cell(z$est, z$se, digits, p)
}
eff_var_defs <- list(
  list(v = "lny0", lab = ROW_TEX[["beta_lny0"]], dig = 4),
  list(v = "inv",  lab = ROW_TEX[["beta_inv"]],  dig = 5),
  list(v = "pop",  lab = ROW_TEX[["beta_pop"]],  dig = 4),
  list(v = "edu",  lab = ROW_TEX[["beta_edu"]],  dig = 5),
  list(v = "rd",   lab = ROW_TEX[["beta_rd"]],   dig = 5)
)
eff_row_lab <- c(direct = "\\quad Direct", indirect = "\\quad Indirect", total = "\\quad Total")
eff_rows <- list()
for (vd in eff_var_defs) {
  first <- TRUE
  for (e in c("direct", "indirect", "total")) {
    cells <- vapply(eff_tex_models, function(nm) eff_cell(nm, vd$v, e, vd$dig), character(1))
    eff_rows[[length(eff_rows) + 1L]] <- c(if (first) vd$lab else "", eff_row_lab[[e]], cells)
    first <- FALSE
  }
}
eff_df <- as.data.frame(do.call(rbind, eff_rows), stringsAsFactors = FALSE)
names(eff_df) <- c("Variable", "Effet", eff_tex_models)
hdr_eff <- paste0("Variable & Effet & ",
                  paste(unname(MODEL_DISP[eff_tex_models]), collapse = " & "), " \\\\")
write_tex_table(eff_df, file.path(dir_tab, "11_effects.tex"),
  caption = "Effets directs, indirects et totaux des variables explicatives, par modele.",
  label = "tab:effets", align = "llrrrrrrrr", size = "\\scriptsize",
  colsep = "2.5pt", header = hdr_eff, midrules = c(3, 6, 9, 12),
  note = paste0("Effets marginaux simules (B = ", B_SIM, " tirages multinormaux des coefficients, graine ",
    SEED, ") a partir de $S_k(W) = (I - \\rho W)^{-1}(\\beta_k I + \\theta_k W)$ : Direct = moyenne des elements ",
    "diagonaux de $S_k$ ; Total = moyenne des sommes de lignes ; Indirect = Total $-$ Direct. ",
    "Ecarts-types simules entre parentheses ; *** p<0,01, ** p<0,05, * p<0,1 (tests asymptotiques sur les tirages). ",
    "FE (M1) et SLX : modeles non spatiaux de reference (pour SLX, ecarts-types simules a partir du vcov robuste ",
    "cluster par region). Pour SEM et SDEM ($\\rho = 0$, $S = I$) : Direct $= \\beta_k$, Indirect $= 0$ (SEM) ",
    "ou $\\theta_k$ (SDEM). La dependance d'erreur ($\\lambda$) n'entre pas dans les effets de $X$ ; ",
    "pour SARAR et GNS, les effets sont ceux de la forme reduite conditionnelle a $X$. SARAR = SARMA (SAC)."))
print(as.data.frame(conv_all[, c("model", "direct_lny0", "b_pct", "b_pct_se", "half_life")]),
      digits = 4, row.names = FALSE)

# =============================================================================
# 6. COMPARAISON DES MODELES ET TESTS DE MODELES EMBOITES (LR ET WALD)
# =============================================================================
message("\n== 6. Comparaison des modeles et tests de modeles emboites ==")
comp <- dplyr::bind_rows(lapply(names(res_all), function(nm) {
  r <- res_all[[nm]]
  if (!isTRUE(r$ok)) return(NULL)
  st <- r$stats
  cv <- conv_all[conv_all$model == nm, ]
  data.frame(model = nm, N = st$N, T = st$Tt, n_obs = st$n_obs, k = st$k,
             logLik = st$logLik, AIC = st$AIC, BIC = st$BIC, R2 = st$r2, sigma2 = st$sigma2,
             rho_Wy = if (isTRUE(r$spec$lag)) st$rho_Wy else NA_real_,
             lambda_Wu = if (isTRUE(r$spec$err)) st$lambda_Wu else NA_real_,
             direct_lny0 = cv$direct_lny0, b_pct = cv$b_pct, b_pct_se = cv$b_pct_se,
             half_life = cv$half_life, half_life_se = cv$half_life_se,
             stringsAsFactors = FALSE)
}))
comp$delta_AIC <- comp$AIC - min(comp$AIC)
comp$delta_BIC <- comp$BIC - min(comp$BIC)
readr::write_excel_csv(comp, file.path(dir_tab, "12_model_comparison.csv"))

comp_tex <- data.frame(
  Modele = unname(MODEL_DISP[comp$model]),
  k = fmt_num(comp$k, 0),
  LogL = fmt_big(comp$logLik, 1),
  AIC = fmt_big(comp$AIC, 1),
  `Delta AIC` = fmt_num(comp$delta_AIC, 1),
  BIC = fmt_big(comp$BIC, 1),
  `Delta BIC` = fmt_num(comp$delta_BIC, 1),
  `R2` = fmt_num(comp$R2, 3),
  `rho` = fmt_num(comp$rho_Wy, 3),
  `lambda` = fmt_num(comp$lambda_Wu, 3),
  `b (%)` = fmt_num(comp$b_pct, 2),
  `Demi-vie` = fmt_num(comp$half_life, 1),
  check.names = FALSE, stringsAsFactors = FALSE)
hdr_comp <- paste0("Modele & $k$ & LogL & AIC & $\\Delta$AIC & BIC & $\\Delta$BIC & $R^2$ & ",
                   "$\\rho$ ($Wy$) & $\\lambda$ ($Wu$) & $b$ (\\%/an) & Demi-vie (ans) \\\\")
write_tex_table(comp_tex, file.path(dir_tab, "12_model_comparison.tex"),
  caption = "Comparaison des modeles : vraisemblance, criteres d'information et vitesse de convergence.",
  label = "tab:comparaison", align = "lrrrrrrrrrrr", size = "\\scriptsize",
  colsep = "2.5pt", header = hdr_comp,
  note = paste0("$k$ = nombre de parametres estimes, variance $\\sigma^2$ incluse ; ",
    "AIC $= -2\\,$LogL $+ 2k$ ; BIC $= -2\\,$LogL $+ k \\ln(NT)$. LogL = quasi-log-vraisemblance ",
    "within calculee directement aux estimes pour tous les modeles (y compris les modeles a erreur spatiale, ",
    "pour lesquels la valeur stockee par \\texttt{splm} est erronee) ; $NT = 4956$. ",
    "$\\Delta$AIC et $\\Delta$BIC sont relatifs au minimum de la colonne. $b$ et la demi-vie sont deduits ",
    "de l'effet direct simule de $\\ln y_0$ (tableau 11). FE (M1) : modele non spatial conditionnel ; ",
    "SLX : modele non spatial avec $WX$ ; SARAR = SARMA (SAC) ; GNS = Manski."))
print(as.data.frame(comp[, c("model", "k", "logLik", "AIC", "delta_AIC", "BIC", "delta_BIC",
                             "R2", "rho_Wy", "lambda_Wu", "b_pct", "half_life")]),
      digits = 4, row.names = FALSE)

# --- Tests de modeles emboites : restrictions lineaires nulles sur le modele
# non restreint (LR sur les QLL propres ; Wald sur le vcov du modele non restreint).
wald_test <- function(cf, vc, restr) {
  idx <- match(restr, names(cf))
  if (anyNA(idx)) stop("Restriction inconnue : ", paste(restr[is.na(idx)], collapse = ", "))
  R <- matrix(0, length(restr), length(cf))
  R[cbind(seq_along(restr), idx)] <- 1
  Rb <- as.numeric(R %*% cf)
  V <- R %*% vc %*% t(R)
  as.numeric(t(Rb) %*% solve(V, Rb))
}
nested_pairs <- list(
  list(u = "GNS",   r = "SDM",   restr = "rho",                     h0 = "$\\lambda = 0$ (erreur spatiale)"),
  list(u = "GNS",   r = "SDEM",  restr = "lambda",                  h0 = "$\\rho = 0$ (retard spatial)"),
  list(u = "GNS",   r = "SARAR", restr = W_TERMS,                   h0 = "$\\theta = 0$ (effets de $WX$)"),
  list(u = "GNS",   r = "SAR",   restr = c("rho", W_TERMS),         h0 = "$\\lambda = 0$ et $\\theta = 0$"),
  list(u = "GNS",   r = "SEM",   restr = c("lambda", W_TERMS),      h0 = "$\\rho = 0$ et $\\theta = 0$"),
  list(u = "GNS",   r = "SLX",   restr = c("lambda", "rho"),        h0 = "$\\rho = \\lambda = 0$"),
  list(u = "GNS",   r = "FE",    restr = c("lambda", "rho", W_TERMS), h0 = "$\\rho = \\lambda = 0$ et $\\theta = 0$"),
  list(u = "SDM",   r = "SAR",   restr = W_TERMS,                   h0 = "$\\theta = 0$"),
  list(u = "SDM",   r = "SLX",   restr = "lambda",                  h0 = "$\\rho = 0$"),
  list(u = "SDM",   r = "FE",    restr = c("lambda", W_TERMS),      h0 = "$\\rho = 0$ et $\\theta = 0$"),
  list(u = "SDEM",  r = "SEM",   restr = W_TERMS,                   h0 = "$\\theta = 0$"),
  list(u = "SDEM",  r = "SLX",   restr = "rho",                     h0 = "$\\lambda = 0$"),
  list(u = "SDEM",  r = "FE",    restr = c("rho", W_TERMS),         h0 = "$\\lambda = 0$ et $\\theta = 0$"),
  list(u = "SARAR", r = "SAR",   restr = "rho",                     h0 = "$\\lambda = 0$"),
  list(u = "SARAR", r = "SEM",   restr = "lambda",                  h0 = "$\\rho = 0$"),
  list(u = "SARAR", r = "FE",    restr = c("lambda", "rho"),        h0 = "$\\rho = \\lambda = 0$"),
  list(u = "SAR",   r = "FE",    restr = "lambda",                  h0 = "$\\rho = 0$"),
  list(u = "SEM",   r = "FE",    restr = "rho",                     h0 = "$\\lambda = 0$"),
  list(u = "SLX",   r = "FE",    restr = W_TERMS,                   h0 = "$\\theta = 0$")
)
nested_df <- dplyr::bind_rows(lapply(nested_pairs, function(pr) {
  ru <- res_all[[pr$u]]; rr <- res_all[[pr$r]]
  if (!isTRUE(ru$ok) || !isTRUE(rr$ok)) {
    return(data.frame(unrestricted = pr$u, restricted = pr$r, H0 = pr$h0, df = NA_integer_,
      LR = NA_real_, p_LR = NA_real_, Wald = NA_real_, p_Wald = NA_real_,
      restrictions_splm = paste(pr$restr, collapse = ", "), decision_LR = NA_character_,
      coherent = NA, stringsAsFactors = FALSE))
  }
  df <- length(pr$restr)
  lr <- max(0, 2 * (ru$stats$logLik - rr$stats$logLik))
  p_lr <- pchisq(lr, df = df, lower.tail = FALSE)
  w <- tryCatch(wald_test(ru$cf, ru$vc, pr$restr), error = function(e) NA_real_)
  p_w <- if (is.na(w)) NA_real_ else pchisq(w, df = df, lower.tail = FALSE)
  data.frame(unrestricted = pr$u, restricted = pr$r, H0 = pr$h0, df = df, LR = lr,
    p_LR = p_lr, Wald = w, p_Wald = p_w,
    restrictions_splm = paste(pr$restr, collapse = ", "),
    decision_LR = ifelse(p_lr < ALPHA, "Rejet H0", "Non rejet H0"),
    coherent = (p_lr < ALPHA) == (p_w < ALPHA), stringsAsFactors = FALSE)
}))
# Cas particulier non lineaire demande par le sujet : SDM contre SEM
# (facteur commun theta_k + rho * beta_k = 0 pour k = 1..K ; le modele restreint
# est alors le SEM avec lambda = rho). Le LR compare le SDM au SEM estime, et
# le Wald non lineaire utilise la matrice delta (derivees analytiques).
if (isTRUE(res_all$SDM$ok) && isTRUE(res_all$SEM$ok)) {
  cf_sdm <- res_all$SDM$cf
  vc_sdm <- res_all$SDM$vc
  rho_hat <- unname(cf_sdm["lambda"])
  g_cf <- setNames(unname(cf_sdm[paste0("W_", X_VARS)]) + rho_hat * unname(cf_sdm[X_VARS]), X_VARS)
  G_cf <- matrix(0, nrow = length(X_VARS), ncol = length(cf_sdm),
                 dimnames = list(X_VARS, names(cf_sdm)))
  for (k in X_VARS) {
    G_cf[k, k] <- rho_hat
    G_cf[k, paste0("W_", k)] <- 1
    G_cf[k, "lambda"] <- unname(cf_sdm[k])
  }
  Vg_cf <- G_cf %*% vc_sdm %*% t(G_cf)
  w_cf <- as.numeric(t(g_cf) %*% solve(Vg_cf, g_cf))
  df_cf <- length(X_VARS)
  lr_cf <- max(0, 2 * (res_all$SDM$stats$logLik - res_all$SEM$stats$logLik))
  p_lr_cf <- pchisq(lr_cf, df = df_cf, lower.tail = FALSE)
  p_w_cf <- pchisq(w_cf, df = df_cf, lower.tail = FALSE)
  nested_df <- dplyr::bind_rows(nested_df, data.frame(
    unrestricted = "SDM", restricted = "SEM",
    H0 = "$\\theta + \\rho\\beta = 0$ (facteur commun)", df = df_cf,
    LR = lr_cf, p_LR = p_lr_cf, Wald = w_cf, p_Wald = p_w_cf,
    restrictions_splm = "theta_k + rho * beta_k = 0 (W_k, k, lambda)",
    decision_LR = ifelse(p_lr_cf < ALPHA, "Rejet H0", "Non rejet H0"),
    coherent = (p_lr_cf < ALPHA) == (p_w_cf < ALPHA), stringsAsFactors = FALSE))
}
readr::write_excel_csv(nested_df, file.path(dir_tab, "13_nested_tests.csv"))
nested_tex <- data.frame(
  `Non restreint` = nested_df$unrestricted, Restreint = nested_df$restricted,
  `H0` = nested_df$H0, ddl = fmt_num(nested_df$df, 0),
  LR = fmt_num(nested_df$LR, 1), `p (LR)` = fmt_p(nested_df$p_LR),
  Wald = fmt_num(nested_df$Wald, 1), `p (Wald)` = fmt_p(nested_df$p_Wald),
  `Decision (5%)` = nested_df$decision_LR,
  check.names = FALSE, stringsAsFactors = FALSE)
write_tex_table(nested_tex, file.path(dir_tab, "13_nested_tests.tex"),
  caption = "Tests de modeles emboites : rapports de vraisemblance et tests de Wald.",
  label = "tab:emboites", align = "lllrrrrrl", size = "\\scriptsize",
  colsep = "2.5pt",
  note = paste0("LR $= 2(\\text{LogL}_{NR} - \\text{LogL}_{R})$, calcule sur les QLL propres ; ",
    "Wald $= (R\\hat\\delta)'[R\\,\\widehat V(\\hat\\delta)R']^{-1}(R\\hat\\delta)$, avec $R\\hat\\delta = 0$ ",
    "les restrictions (coefficients nuls du modele non restreint). Les deux statistiques suivent un ",
    "$\\chi^2$ a ddl degres de liberte sous $H_0$. Les restrictions portent sur les noms bruts de \\texttt{splm} : ",
    "\\texttt{lambda} = $\\rho$ ($Wy$), \\texttt{rho} = $\\lambda$ ($Wu$), \\texttt{W\\_*} = $\\theta$. ",
    "SDM et SEM ne sont pas emboites au sens standard ; le cas particulier du facteur commun ",
    "$\\theta + \\rho\\beta = 0$ (SDM contre SEM, qui donne le SEM avec $\\lambda = \\rho$) est teste ",
    "par un Wald non lineaire (matrice delta) et par le LR SDM/SEM. En presence de colinearite ",
    "$\\rho$/$\\lambda$ sur la crete de la vraisemblance profilee, le Wald local peut s'ecarter ",
    "sensiblement du LR, generalement privilegie ; les deux statistiques sont reportees."))
print(as.data.frame(nested_df[, c("unrestricted", "restricted", "df", "LR", "p_LR", "Wald", "p_Wald")]),
      digits = 3, row.names = FALSE)
if (any(!nested_df$coherent, na.rm = TRUE))
  message("  Attention : desaccord LR / Wald (5%) pour : ",
          paste(nested_df$unrestricted[!nested_df$coherent], "vs", nested_df$restricted[!nested_df$coherent], collapse = " ; "))

# =============================================================================
# 7. ROBUSTESSE
# =============================================================================
message("\n== 7. Robustesse ==")
run_robust_spec <- function(dimension, spec, dat, xnames, Wm, regions_used, pers,
                            Wlistw = NULL, horizon = 1, var_X5 = "rd",
                            models = names(MODEL_SPECS)) {
  message(sprintf("  - %s | %s (N=%d, T=%d)", dimension, spec,
                  length(regions_used), length(pers)))
  res <- estimate_all(dat, xnames, Wm, regions_used, pers, Wlistw = Wlistw,
                      models = models, B = B_SIM_ROB, horizon = horizon, seed = SEED,
                      LeeYu = TRUE, verbose = FALSE)
  dplyr::bind_rows(lapply(names(res), function(nm) {
    cbind(data.frame(dimension = dimension, spec = spec, model = nm,
                     stringsAsFactors = FALSE),
          summarise_fit(res[[nm]], xnames, regions_used, pers, var_X5 = var_X5))
  }))
}

rob_list <- list()
# 7.1 Autres matrices W : k = 4, 6, 10 (k = 5 = specification de reference)
ref_w5 <- dplyr::bind_rows(lapply(names(sp_main), function(nm) {
  cbind(data.frame(dimension = "Matrice W", spec = "k = 5 (reference)", model = nm,
                   stringsAsFactors = FALSE),
        summarise_fit(sp_main[[nm]], X_VARS, regions, years, var_X5 = "rd"))
}))
for (k in c(4L, 5L, 6L, 10L)) {
  if (k == 5L) {
    rob_list[["W5"]] <- ref_w5
  } else {
    Wmk <- spdep::listw2mat(get_listw(k))
    rob_list[[paste0("W", k)]] <- run_robust_spec("Matrice W", paste0("k = ", k),
      panel_base, X_VARS, Wmk, regions, years, Wlistw = get_listw(k))
  }
}
# 7.2 Sous-periodes : avant / apres la crise de 2008
for (sp in list(c(2001L, 2008L), c(2009L, 2021L))) {
  yr <- sp[1]:sp[2]
  dat_sp <- panel_base[panel_base$per %in% yr, ]
  rob_list[[paste0("sub", sp[1])]] <- run_robust_spec("Sous-periode", paste0(sp[1], "-", sp[2]),
    dat_sp, X_VARS, Wm5, regions, yr, Wlistw = W5_lw)
}
# 7.3 Moyennes sur 3 ans (7 periodes : 2001-2003, ..., 2019-2021)
# g = moyenne de g sur la fenetre ; lny0 = log PIB/hab. de l'annee precedant la
# fenetre (= lny0 de la 1re annee de la fenetre) ; controles = moyennes sur la
# fenetre. La vitesse est annualisee : b = -ln(1 + 3 d)/3 (horizon = 3).
periods3 <- seq(2001L, 2019L, by = 3L)
dat3 <- panel_base |>
  dplyr::mutate(.win = (per - 2001L) %/% 3L) |>
  dplyr::group_by(.win, geo) |>
  dplyr::summarise(start = min(per), g = mean(g), lny0 = lny0[which.min(per)],
                   inv = mean(inv), pop = mean(pop), edu = mean(edu), rd = mean(rd),
                   hrst = mean(hrst), post2014 = post2014[which.min(per)],
                   .groups = "drop") |>
  dplyr::transmute(geo, per = as.integer(start), g, lny0, inv, pop, edu, rd, hrst,
                   post2014) |>
  as.data.frame()
stopifnot(nrow(dat3) == N * length(periods3), !anyNA(dat3))
rob_list[["moy3"]] <- run_robust_spec("Moyennes 3 ans", "7 periodes de 3 ans", dat3,
  X_VARS, Wm5, regions, periods3, Wlistw = W5_lw, horizon = 3)
# 7.4 Exclusion des regions capitales (W sous-matrice re-normalisee en lignes)
if (!all(CAPITALS %in% regions))
  stop("Regions capitales absentes de l'univers : ", paste(setdiff(CAPITALS, regions), collapse = ", "))
keep_cap <- setdiff(regions, CAPITALS)
Wm_cap <- Wm5[keep_cap, keep_cap, drop = FALSE]
Wm_cap <- Wm_cap / rowSums(Wm_cap)
lw_cap <- spdep::mat2listw(Wm_cap, style = "W")
dat_cap <- panel_base[panel_base$geo %in% keep_cap, ]
rob_list[["capitaux"]] <- run_robust_spec("Echantillon",
  paste0("hors ", length(CAPITALS), " capitales (N = ", length(keep_cap), ")"),
  dat_cap, X_VARS, Wm_cap, keep_cap, years, Wlistw = lw_cap)
# 7.5 Variable R&D alternative : taux de HRST (% de la population 15-74 ans)
dat_hrst <- panel_base[, c("geo", "per", "g", "lny0", "inv", "pop", "edu", "hrst", "post2014")]
x_hrst <- c("lny0", "inv", "pop", "edu", "hrst")
rob_list[["hrst"]] <- run_robust_spec("Variable R&D", "HRST (% population)", dat_hrst,
  x_hrst, Wm5, regions, years, Wlistw = W5_lw, var_X5 = "hrst")
# 7.6 Valeurs extremes : croissance winsorisee aux 1er et 99e centiles
qg <- unname(quantile(panel_base$g, c(0.01, 0.99)))
dat_w <- panel_base
dat_w$g <- pmin(pmax(dat_w$g, qg[1]), qg[2])
n_wins <- sum(dat_w$g != panel_base$g)
rob_list[["winsor"]] <- run_robust_spec("Valeurs extremes",
  sprintf("winsorisation g 1-99%% (%d obs.)", n_wins),
  dat_w, X_VARS, Wm5, regions, years, Wlistw = W5_lw)

rob_long <- dplyr::bind_rows(rob_list)
readr::write_excel_csv(rob_long, file.path(dir_tab, "14_robustesse_long.csv"))
n_fail <- sum(!rob_long$ok)
message(sprintf("  Robustesse : %d ajustements (%d echecs)", nrow(rob_long), n_fail))
if (n_fail > 0) print(as.data.frame(rob_long[!rob_long$ok, c("dimension", "spec", "model")]))

# --- Tableau de synthese LaTeX : les 4 modeles principaux
rob_syn_models <- c("SAR", "SDM", "SARAR", "GNS")
rob_syn <- rob_long[rob_long$model %in% rob_syn_models, ]
rob_syn$bloc <- paste0(rob_syn$dimension, " : ", rob_syn$spec)
rob_syn$Modele <- unname(MODEL_DISP[rob_syn$model])
readr::write_excel_csv(rob_syn, file.path(dir_tab, "14_robustesse_synthese.csv"))
syn_tex <- data.frame(
  Specification = tex_escape(rob_syn$bloc),
  Modele = tex_escape(rob_syn$Modele),
  `rho` = cell_star(rob_syn$rho_Wy, rob_syn$p_rho_Wy, 3),
  `lambda` = cell_star(rob_syn$lambda_Wu, rob_syn$p_lambda_Wu, 3),
  `beta lny0` = cell_star(rob_syn$beta_lny0, rob_syn$p_lny0, 4),
  `Direct lny0` = fmt_num(rob_syn$direct_lny0, 4),
  `b (%)` = fmt_num(rob_syn$b_pct, 2),
  `Demi-vie` = fmt_num(rob_syn$half_life, 1),
  LogL = fmt_big(rob_syn$logLik, 1),
  AIC = fmt_big(rob_syn$AIC, 1),
  check.names = FALSE, stringsAsFactors = FALSE)
hdr_syn <- paste0("Specification & Modele & $\\rho$ & $\\lambda$ & $\\beta_{\\ln y_0}$ & ",
                  "Direct $\\ln y_0$ & $b$ (\\%/an) & Demi-vie (ans) & LogL & AIC \\\\")
mid_syn <- which(rob_syn$bloc[-nrow(rob_syn)] != rob_syn$bloc[-1])
write_tex_table(syn_tex, file.path(dir_tab, "14_robustesse_synthese.tex"),
  caption = "Robustesse : parametres spatiaux et vitesse de convergence des quatre modeles principaux.",
  label = "tab:robustesse", align = "llrrrrrrrr", size = "\\scriptsize",
  colsep = "2.5pt", header = hdr_syn, midrules = mid_syn, resize = TRUE,
  note = paste0("Chaque bloc est une specification ($N$, $T$ et effets detailles dans le CSV). ",
    "Matrice W : k plus proches voisins (k = 4, 5, 6, 10) ; sous-periodes 2001-2008 et 2009-2021 ; ",
    "moyennes sur 3 ans (7 periodes, $b$ annualisee : $b = -\\ln(1 + 3 d)/3$, $d$ = effet direct) ; ",
    "exclusion des 27 regions capitales (W re-normalisee) ; R\\&D remplacee par le taux de HRST ; ",
    "croissance $g$ winsorisee aux 1er et 99e centiles. *** p<0,01, ** p<0,05, * p<0,1 ",
    "(ecarts-types non reportes ici, voir le CSV). SARAR = SARMA (SAC)."))
print(as.data.frame(rob_syn[rob_syn$model == "GNS",
                            c("bloc", "rho_Wy", "lambda_Wu", "beta_lny0", "b_pct", "half_life", "AIC")]),
      digits = 3, row.names = FALSE)

# =============================================================================
# 8. ROBUSTESSE : RUPTURE DE SERIE DE L'EDUCATION (2014)
# =============================================================================
message("\n== 8. Robustesse : rupture de serie de l'education (edat_lfse_04, 2014) ==")
# La serie d'education change de nomenclature (ISCED 1997 -> ISCED 2011) en 2014.
# Les effets fixes temporels absorbent un eventuel saut de niveau moyen, mais
# pas une modification de la pente de l'education. On teste donc :
#   A. reference within 2D ;
#   B. within 2D + interaction edu x post2014 (rupture de pente) ;
#   C. within 1D (regions seules) + indicatrice post2014 (rupture de niveau) ;
#   D. within 1D + post2014 + interaction edu x post2014 ;
#   E. SDM (within 2D) avec edu_post et son decalage spatial W_edu_post ;
#   F. SARAR / SARMA (within 2D) avec edu_post.
dat_b <- dat_main
dat_b$edu_post <- dat_b$edu * dat_b$post2014
dat_b <- prep_dat(dat_b, c(X_VARS, "edu_post"), Wm5, regions, years, wx = TRUE)
pd_b <- plm::pdata.frame(dat_b, index = c("geo", "per"))
m_edu_A <- plm::plm(g ~ lny0 + inv + pop + edu + rd, data = pd_b, model = "within", effect = "twoways")
m_edu_B <- plm::plm(g ~ lny0 + inv + pop + edu + rd + edu_post, data = pd_b, model = "within", effect = "twoways")
m_edu_C <- plm::plm(g ~ lny0 + inv + pop + edu + rd + post2014, data = pd_b, model = "within", effect = "individual")
m_edu_D <- plm::plm(g ~ lny0 + inv + pop + edu + rd + post2014 + edu_post, data = pd_b, model = "within", effect = "individual")
sp_edu <- estimate_all(dat_b, c(X_VARS, "edu_post"), Wm5, regions, years, Wlistw = W5_lw,
                       models = c("SDM", "SARAR"), B = B_SIM_ROB, seed = SEED,
                       LeeYu = TRUE, verbose = FALSE)

edu_row_plm <- function(label, modele, ef, m, xn) {
  cf <- coef(m); se <- sqrt(diag(vcov(m))); names(se) <- names(cf)
  gv <- function(nm) if (nm %in% names(cf)) unname(cf[nm]) else NA_real_
  gs <- function(nm) if (nm %in% names(cf)) unname(se[nm]) else NA_real_
  gp <- function(nm) if (is.na(gs(nm))) NA_real_ else 2 * pnorm(-abs(gv(nm) / gs(nm)))
  if (grepl("within 1D", modele, fixed = TRUE)) {
    # Modeles a effets fixes regionaux seuls : la QLL est calculee sur les
    # residus within 1D (sans jacobien ni doubles effets fixes), k = longueur(cf)+1.
    e <- residuals(m); n_m <- length(e); s2 <- mean(e^2)
    ll <- -n_m / 2 * (log(2 * pi) + 1 + log(s2))
    k_m <- length(cf) + 1L
    st <- list(logLik = ll, AIC = -2 * ll + 2 * k_m)
  } else {
    st <- model_qll(cf, dat_b, Wm5, ev5, regions, years, xnames = xn, lag = FALSE,
                    err = FALSE, wx = FALSE)
  }
  data.frame(spec = label, modele = modele, effets_fixes = ef,
    beta_edu = gv("edu"), se_edu = gs("edu"), p_edu = gp("edu"),
    beta_edu_post = gv("edu_post"), se_edu_post = gs("edu_post"), p_edu_post = gp("edu_post"),
    beta_post2014 = gv("post2014"), se_post2014 = gs("post2014"), p_post2014 = gp("post2014"),
    rho_Wy = NA_real_, se_rho_Wy = NA_real_, lambda_Wu = NA_real_, se_lambda_Wu = NA_real_,
    logLik = st$logLik, AIC = st$AIC, stringsAsFactors = FALSE)
}
edu_row_sp <- function(label, r) {
  if (!isTRUE(r$ok)) return(NULL)
  cf <- r$cf; se <- sqrt(diag(r$vc)); names(se) <- names(cf)
  gv <- function(nm) if (nm %in% names(cf)) unname(cf[nm]) else NA_real_
  gs <- function(nm) if (nm %in% names(cf)) unname(se[nm]) else NA_real_
  gp <- function(nm) if (is.na(gs(nm))) NA_real_ else 2 * pnorm(-abs(gv(nm) / gs(nm)))
  data.frame(spec = label, modele = r$model, effets_fixes = "twoways (within 2D)",
    beta_edu = gv("edu"), se_edu = gs("edu"), p_edu = gp("edu"),
    beta_edu_post = gv("edu_post"), se_edu_post = gs("edu_post"), p_edu_post = gp("edu_post"),
    beta_post2014 = NA_real_, se_post2014 = NA_real_, p_post2014 = NA_real_,
    rho_Wy = r$stats$rho_Wy,
    se_rho_Wy = if ("lambda" %in% names(cf)) unname(se["lambda"]) else NA_real_,
    lambda_Wu = if (isTRUE(r$spec$err)) r$stats$lambda_Wu else NA_real_,
    se_lambda_Wu = if ("rho" %in% names(cf)) unname(se["rho"]) else NA_real_,
    logLik = r$stats$logLik, AIC = r$stats$AIC, stringsAsFactors = FALSE)
}
edu_break <- dplyr::bind_rows(
  edu_row_plm("A (reference)", "FE within 2D", "regions + annees", m_edu_A, X_VARS),
  edu_row_plm("B (+ interaction)", "FE within 2D", "regions + annees", m_edu_B, c(X_VARS, "edu_post")),
  edu_row_plm("C (niveau post-2014)", "FE within 1D", "regions", m_edu_C, c(X_VARS, "post2014")),
  edu_row_plm("D (niveau + interaction)", "FE within 1D", "regions", m_edu_D, c(X_VARS, "post2014", "edu_post")),
  edu_row_sp("E (SDM + interaction)", sp_edu$SDM),
  edu_row_sp("F (SARAR + interaction)", sp_edu$SARAR)
)
readr::write_excel_csv(edu_break, file.path(dir_tab, "15_rupture_education.csv"))
edu_cell <- function(est, se, p, dig) shortstack_cell(est, se, dig, p)
edu_tex <- data.frame(
  Specification = edu_break$spec, Modele = edu_break$modele,
  `Effets fixes` = edu_break$effets_fixes,
  `beta edu` = edu_cell(edu_break$beta_edu, edu_break$se_edu, edu_break$p_edu, 5),
  `beta edu x post` = edu_cell(edu_break$beta_edu_post, edu_break$se_edu_post, edu_break$p_edu_post, 5),
  `beta post2014` = edu_cell(edu_break$beta_post2014, edu_break$se_post2014, edu_break$p_post2014, 5),
  `rho` = edu_cell(edu_break$rho_Wy, edu_break$se_rho_Wy, NA_real_, 3),
  `lambda` = edu_cell(edu_break$lambda_Wu, edu_break$se_lambda_Wu, NA_real_, 3),
  LogL = fmt_big(edu_break$logLik, 1),
  check.names = FALSE, stringsAsFactors = FALSE)
hdr_edu <- paste0("Specification & Modele & Effets fixes & $\\beta_{\\text{edu}}$ & ",
                  "$\\beta_{\\text{edu} \\times \\text{post}}$ & $\\beta_{\\text{post2014}}$ & ",
                  "$\\rho$ & $\\lambda$ & LogL \\\\")
write_tex_table(edu_tex, file.path(dir_tab, "15_rupture_education.tex"),
  caption = "Controle de la rupture de serie 2014 de l'education superieure (interaction avec post2014).",
  label = "tab:rupture_education", align = "lllrrrrrr", size = "\\scriptsize",
  colsep = "2.5pt", header = hdr_edu,
  note = paste0("\\texttt{edu} : part de la population 25-64 ans diplomee du superieur (\\texttt{edat\\_lfse\\_04}) ; ",
    "\\texttt{post2014} = 1 a partir de 2014 ; \\texttt{edu\\_post} $=$ \\texttt{edu} $\\times$ \\texttt{post2014}. ",
    "Avec des effets fixes temporels, \\texttt{post2014} est colineaire aux indicatrices d'annees : on teste ",
    "donc une rupture de pente (B, D, E, F), et une rupture de niveau dans une specification a effets fixes ",
    "regionaux uniquement (C, D). Dans E, le SDM inclut \\texttt{edu\\_post} et $W$\\texttt{edu\\_post}. ",
    "Ecart-type entre parentheses ; *** p<0,01, ** p<0,05, * p<0,1. SARAR = SARMA (SAC)."))
print(as.data.frame(edu_break[, c("spec", "modele", "beta_edu", "beta_edu_post", "p_edu_post",
                                  "beta_post2014", "rho_Wy", "lambda_Wu", "logLik")]),
      digits = 3, row.names = FALSE)

# =============================================================================
# 9. FIGURE DE SYNTHESE : VITESSE DE CONVERGENCE ET EFFETS DE ln y0
# =============================================================================
message("\n== 9. Figure de synthese (fig07) ==")
fig_a <- conv_all
fig_a$model <- factor(fig_a$model, levels = rev(names(res_all)))
fig_a$lo <- fig_a$b_pct - CI_Z * fig_a$b_pct_se
fig_a$hi <- fig_a$b_pct + CI_Z * fig_a$b_pct_se
p_a <- ggplot(fig_a, aes(x = model, y = b_pct)) +
  geom_hline(yintercept = 0, colour = "grey60", linewidth = 0.3) +
  geom_errorbar(aes(ymin = lo, ymax = hi), width = 0.2, colour = "#1b6ca8") +
  geom_point(size = 2, colour = "#1b6ca8") +
  coord_flip() +
  labs(title = "(a) Vitesse de convergence b (% par an)",
       subtitle = "Effet direct simule de ln y0 ; IC a 95 %",
       x = NULL, y = "b (%/an)") +
  theme_minimal(base_size = 10)
fig_b <- eff_all[eff_all$variable == "lny0" & eff_all$effect %in% c("direct", "indirect"), ]
fig_b$model <- factor(fig_b$model, levels = rev(names(res_all)))
fig_b$effect <- factor(fig_b$effect, levels = c("direct", "indirect"),
                       labels = c("Direct", "Indirect"))
fig_b$lo <- fig_b$est - CI_Z * fig_b$se
fig_b$hi <- fig_b$est + CI_Z * fig_b$se
p_b <- ggplot(fig_b, aes(x = model, y = est, colour = effect)) +
  geom_hline(yintercept = 0, colour = "grey60", linewidth = 0.3) +
  geom_errorbar(aes(ymin = lo, ymax = hi), width = 0.2,
                position = position_dodge(width = 0.5)) +
  geom_point(size = 2, position = position_dodge(width = 0.5)) +
  coord_flip() +
  scale_colour_manual(values = c(Direct = "#1b6ca8", Indirect = "#d1495b")) +
  labs(title = "(b) Effet de ln y0 sur la croissance : direct et indirect",
       subtitle = "Effets simules (B = 2000 tirages), IC a 95 %",
       x = NULL, y = "Effet sur g", colour = NULL) +
  theme_minimal(base_size = 10) + theme(legend.position = "bottom")
p_fig7 <- p_a + p_b + patchwork::plot_layout(widths = c(1, 1.25))
save_plot(p_fig7, "fig07_vitesse_et_effets", 11, 4.6)
rm(fig_a, fig_b, p_a, p_b, p_fig7)

# =============================================================================
# 10. FIN
# =============================================================================
writeLines(capture.output(sessionInfo()), file.path(ROOT, "outputs", "sessionInfo_02.txt"))
message("\n== Etape 2 terminee ==")
message("  Tableaux : ", dir_tab)
message("  Figure   : ", file.path(dir_fig, "fig07_vitesse_et_effets.png"))
