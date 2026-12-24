#!/usr/bin/env Rscript
# =============================================================================
# 01_data_and_eda.R
# Convergence regionale et effets de debordement dans l'Union europeenne
# Etape 1 : telechargement Eurostat/GISCO, harmonisation NUTS 2024, panel
#            cylindre 2001-2021, matrice de poids W, analyse exploratoire.
#
# Sorties :
#   data/raw/            : tables Eurostat filtrees (RDS) + caches
#   data/processed/      : panel.rds, weights.rds, nuts2_sf.rds, crosswalk.rds...
#   outputs/tables/      : tableaux CSV + LaTeX
#   outputs/figures/     : figures PNG + PDF
#
# Execution :  Rscript 01_data_and_eda.R   (ou source("01_data_and_eda.R"))
# Prerequis :  R >= 4.2, connexion Internet au premier lancement.
#              Les packages manquants sont installes automatiquement.
# =============================================================================

# -----------------------------------------------------------------------------
# 0. PARAMETRES GENERAUX
# -----------------------------------------------------------------------------
YEAR_MIN   <- 2001L          # premiere annee d'estimation (g_it)
YEAR_MAX   <- 2021L          # derniere annee (R&D disponible)
YEARS      <- YEAR_MIN:YEAR_MAX
YEARS_EXT  <- 2000L:YEAR_MAX # 2000 inclus : niveau initial y_{i,2000} et lissage
NUTS_YEAR  <- "2024"         # meme millesime NUTS que les donnees Eurostat
K_MAIN     <- 5L             # k plus proches voisins (specification principale)
K_ROBUST   <- c(4L, 6L, 10L) # matrices de robustesse (note de cadrage : k = 4, 6, 10)
REFRESH_RAW <- FALSE         # TRUE : force le re-telechargement des tables brutes
EXCLUDE_RE  <- "^FRY|^ES70|^PT20|^PT30"   # regions ultrapheripheriques exclues
EU27 <- c("AT","BE","BG","CY","CZ","DE","DK","EE","EL","ES","FI","FR","HR",
          "HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK")

# -----------------------------------------------------------------------------
# 0.1 Racine du projet et arborescence
# -----------------------------------------------------------------------------
script_arg <- grep("^--file=", commandArgs(trailingOnly = FALSE), value = TRUE)
ROOT <- if (length(script_arg) > 0) {
  dirname(normalizePath(sub("^--file=", "", script_arg[1]), winslash = "/"))
} else normalizePath(getwd(), winslash = "/")
# Si le script est source() depuis un autre fichier (ex. lanceur), on retombe
# sur le repertoire de travail courant.
if (!file.exists(file.path(ROOT, "01_data_and_eda.R")))
  ROOT <- normalizePath(getwd(), winslash = "/")
message("Repertoire de travail (racine du projet) : ", ROOT)

dir_raw   <- file.path(ROOT, "data", "raw")
dir_proc  <- file.path(ROOT, "data", "processed")
dir_fig   <- file.path(ROOT, "outputs", "figures")
dir_tab   <- file.path(ROOT, "outputs", "tables")
dir_es    <- file.path(dir_raw, "eurostat_cache")
dir_gisco <- file.path(dir_raw, "gisco_cache")
for (d in c(dir_raw, dir_proc, dir_fig, dir_tab, dir_es, dir_gisco)) {
  dir.create(d, showWarnings = FALSE, recursive = TRUE)
}

# -----------------------------------------------------------------------------
# 0.2 Packages
# -----------------------------------------------------------------------------
pkgs <- c("eurostat", "giscoR", "sf", "spdep", "dplyr", "tidyr", "ggplot2",
          "readr", "stringr", "patchwork", "MASS")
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
# 0.3 Aides diverses (formats, LaTeX, figures)
# -----------------------------------------------------------------------------
fmt <- function(x, digits = 3) {
  formatC(x, format = "f", digits = digits, big.mark = " ")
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
# Ecriture d'un tableau LaTeX (booktabs) a partir d'un data.frame de caracteres
write_tex_table <- function(df, file, caption, label, align = NULL,
                            size = "\\small", note = NULL, resize = FALSE) {
  df[] <- lapply(df, as.character)
  if (is.null(align)) align <- paste0("l", paste(rep("r", ncol(df) - 1), collapse = ""))
  header <- paste(tex_escape(names(df)), collapse = " & ")
  body   <- apply(df, 1, function(r) paste(r, collapse = " & "))
  lines <- c(
    paste0("% Tableau genere par 01_data_and_eda.R -- necessite \\usepackage{booktabs}",
           if (resize) " et \\usepackage{graphicx}" else ""),
    "\\begin{table}[!htbp]", "\\centering",
    paste0("\\caption{", caption, "}"),
    paste0("\\label{", label, "}"),
    size,
    if (resize) c("\\resizebox{\\linewidth}{!}{%", paste0("\\begin{tabular}{", align, "}")) else
      paste0("\\begin{tabular}{", align, "}"),
    "\\toprule",
    paste0(header, " \\\\"),
    "\\midrule",
    paste0(body, " \\\\"),
    "\\bottomrule",
    "\\end{tabular}",
    if (resize) "}",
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
# Variance ponderee (evite une dependance supplementaire)
wvar <- function(x, w) {
  m <- sum(w * x) / sum(w)
  sum(w * (x - m)^2) / sum(w)
}
# Marqueurs d'attribution obligatoires sous les cartes
CREDIT <- "\u00a9 EuroGeographics pour les limites administratives"

# =============================================================================
# 1. TELECHARGEMENT DES DONNEES EUROSTAT ET VERIFICATION DES FILTRES
# =============================================================================
message("\n== 1. Telechargement / verification des tables Eurostat ==")

TABLES <- list(
  growth = list(id = "nama_10r_2gvagr", filters = list(na_item = "B1GQ", unit = "PCH_PRE")),
  gdp    = list(id = "nama_10r_2gdp",    filters = list(unit = c("EUR_HAB", "MIO_EUR"))),
  gfcf   = list(id = "nama_10r_2gfcf",   filters = list(sector = "S1", currency = "MIO_EUR",
                                                        nace_r2 = "TOTAL")),
  pop    = list(id = "demo_r_gind3",     filters = list(indic_de = "GROWRT")),
  jan    = list(id = "demo_r_gind3",     filters = list(indic_de = "JAN")),
  edu    = list(id = "edat_lfse_04",     filters = list(sex = "T", age = "Y25-64",
                                                        isced11 = "ED5-8", unit = "PC")),
  rd     = list(id = "rd_e_gerdreg",     filters = list(sectperf = "TOTAL", unit = "PC_GDP")),
  hrst   = list(id = "hrst_st_rcat",     filters = list(category = "HRST", unit = "PC_POP"))
)

fetch_eurostat <- function(name, id, filters) {
  f <- file.path(dir_raw, paste0(name, ".rds"))
  if (file.exists(f) && !REFRESH_RAW) {
    message(sprintf("  [cache] %-7s <- %s.rds", name, name))
    return(readRDS(f))
  }
  message(sprintf("  [API]   %-7s <- %s", name, id))
  x <- NULL
  for (i in 1:4) {
    x <- tryCatch(
      eurostat::get_eurostat(id, time_format = "num", filters = filters,
                             cache = TRUE, cache_dir = dir_es, update_cache = FALSE,
                             keepFlags = FALSE, verbose = FALSE),
      error = function(e) e)
    if (!inherits(x, "error")) break
    message("    tentative ", i, " echouee : ", conditionMessage(x))
    Sys.sleep(5)
  }
  if (inherits(x, "error")) stop("Telechargement impossible pour ", name, " (", id, ")")
  x <- dplyr::as_tibble(x)
  # --- verification que les filtres demandes sont bien respectes ---
  for (nm in names(filters)) {
    if (!nm %in% names(x)) stop("Colonne de filtre absente pour ", name, " : ", nm)
    vals <- unique(as.character(x[[nm]]))
    if (length(vals) == 0 || !all(vals %in% filters[[nm]]))
      stop("Filtre non respecte pour ", name, " / ", nm, " : valeurs renvoyees = ",
           paste(vals, collapse = ", "))
  }
  if (!"values" %in% names(x)) stop("Colonne 'values' absente pour ", name)
  x$time <- as.integer(round(x$time))
  saveRDS(x, f)
  x
}

raw <- list()
for (nm in names(TABLES)) {
  raw[[nm]] <- fetch_eurostat(nm, TABLES[[nm]]$id, TABLES[[nm]]$filters)
}

# Tableau de synthese "verification des filtres" (livrable de l'etape 1)
filter_check <- dplyr::bind_rows(lapply(names(TABLES), function(nm) {
  spec <- TABLES[[nm]]; x <- raw[[nm]]
  tibble::tibble(
    table        = nm,
    dataset      = spec$id,
    filtres      = paste(names(spec$filters),
                         vapply(spec$filters, paste, character(1), collapse = "+"),
                         sep = "=", collapse = "; "),
    colonnes     = paste(setdiff(names(x), c("values", "time", "geo")), collapse = ","),
    n_lignes     = nrow(x),
    n_geo        = dplyr::n_distinct(x$geo),
    niveaux_geo  = paste(names(table(nchar(x$geo))), as.integer(table(nchar(x$geo))),
                         sep = ":", collapse = " "),
    annee_min    = min(x$time), annee_max = max(x$time),
    n_valeurs_na = sum(is.na(x$values))
  )
}))
print(as.data.frame(filter_check[, c("table", "dataset", "filtres", "n_lignes", "annee_min", "annee_max")]))
readr::write_excel_csv(filter_check, file.path(dir_tab, "00_eurostat_filtres_verifies.csv"))

# =============================================================================
# 2. CONTOURS NUTS 2024 (GISCO) ET UNIVERS DES REGIONS
# =============================================================================
message("\n== 2. Contours NUTS 2024 (GISCO) ==")
nuts_file <- file.path(dir_proc, "nuts2_sf.rds")
if (file.exists(nuts_file) && !REFRESH_RAW) {
  nuts2 <- readRDS(nuts_file)
} else {
  nuts_raw <- giscoR::gisco_get_nuts(year = NUTS_YEAR, nuts_level = "2", resolution = "20",
                                     epsg = 3035, cache_dir = dir_gisco, update_cache = FALSE,
                                     verbose = FALSE, ext = "geojson")
  nuts2 <- nuts_raw |>
    dplyr::filter(CNTR_CODE %in% EU27, LEVL_CODE == 2, !grepl(EXCLUDE_RE, NUTS_ID)) |>
    dplyr::select(NUTS_ID, NUTS_NAME, CNTR_CODE, geometry)
  saveRDS(nuts2, nuts_file)
}
stopifnot(inherits(nuts2, "sf"), sf::st_crs(nuts2)$epsg == 3035L)
regions <- sort(unique(nuts2$NUTS_ID), method = "radix")
nuts2   <- nuts2[match(regions, nuts2$NUTS_ID), ]
stopifnot(identical(nuts2$NUTS_ID, regions), !anyDuplicated(regions))
message(sprintf("  %d regions NUTS 2 dans l'UE27 hors ultrapheripheriques (NUTS %s, EPSG:3035).",
                length(regions), NUTS_YEAR))
if (length(regions) != 236L)
  warning("Le nombre de regions NUTS 2 UE27 hors ultrapheripheriques n'est pas 236 : ", length(regions))

# Controle d'egalite entre l'univers GISCO et les codes des tables "natives NUTS 2024"
# (croissance, PIB, FBCF) : ces tables doivent couvrir exactement les 236 regions.
check_native <- function(x, nm) {
  g4 <- unique(x$geo[x$time %in% YEARS & nchar(x$geo) == 4])
  manquants <- setdiff(regions, g4)
  hors_univers <- setdiff(g4, regions)
  tibble::tibble(table = nm, n_codes_4 = length(g4), n_manquants = length(manquants),
                 codes_manquants = paste(manquants, collapse = " "),
                 n_hors_univers = length(hors_univers),
                 codes_hors_univers = paste(hors_univers, collapse = " "))
}
universe_check <- dplyr::bind_rows(
  check_native(raw$growth, "nama_10r_2gvagr"),
  check_native(raw$gdp |> dplyr::filter(unit == "EUR_HAB"), "nama_10r_2gdp (EUR_HAB)"),
  check_native(raw$gdp |> dplyr::filter(unit == "MIO_EUR"), "nama_10r_2gdp (MIO_EUR)"),
  check_native(raw$gfcf, "nama_10r_2gfcf")
)
print(as.data.frame(universe_check))
readr::write_excel_csv(universe_check, file.path(dir_tab, "01_nuts_univers_check.csv"))
if (universe_check$n_manquants[nrow(universe_check)] > 0)
  stop("La table FBCF ne couvre pas toutes les regions de l'univers NUTS 2024.")

# =============================================================================
# 3. TABLE DE CORRESPONDANCE DES ANCIENS CODES NUTS -> NUTS 2024
# =============================================================================
# Les tables Eurostat melangent plusieurs millesimes NUTS. Les anciens codes
# sont rattaches aux regions NUTS 2024 :
#   - renommages 1:1 (poids 1) : NL, SI et regions francaises (R&D) ;
#   - scissions / fusions : l'ancienne region agregee sert de proxy a chacune de
#     ses composantes (poids 1 : PL12 -> PL91 et PL92, LT00, HU10, HR04, PT16,
#     PT17, IE01, IE02), sauf IE06 (combinaison de IE01 et IE02, poids 0.5)
#     et PT1D (combinaison de PT16 et PT17, poids 0.5).
# Convention : une valeur DIRECTE (code NUTS 2024) est toujours prioritaire sur
# une valeur issue de la correspondance.
# -----------------------------------------------------------------------------
cw_rename <- c("NL31" = "NL35", "NL33" = "NL36", "SI01" = "SI03", "SI02" = "SI04")
cw_fr <- c("FR21" = "FRF2", "FR22" = "FRE2", "FR23" = "FRD2", "FR24" = "FRB0",
           "FR25" = "FRD1", "FR26" = "FRC1", "FR30" = "FRE1", "FR41" = "FRF3",
           "FR42" = "FRF1", "FR43" = "FRC2", "FR51" = "FRG0", "FR52" = "FRH0",
           "FR53" = "FRI3", "FR61" = "FRI1", "FR62" = "FRJ2", "FR63" = "FRI2",
           "FR71" = "FRK2", "FR72" = "FRK1", "FR81" = "FRJ1", "FR82" = "FRL0",
           "FR83" = "FRM0")
cw_pl <- c("PL11" = "PL71", "PL31" = "PL81",
           "PL32" = "PL82", "PL33" = "PL72", "PL34" = "PL84")

cw_rename_df <- dplyr::bind_rows(
  tibble::tibble(from = names(cw_rename), to = unname(cw_rename), weight = 1,
                 type = "renommage 1:1"),
  tibble::tibble(from = names(cw_fr), to = unname(cw_fr), weight = 1, type = "renommage 1:1"),
  tibble::tibble(from = names(cw_pl), to = unname(cw_pl), weight = 1, type = "renommage 1:1")
)
# Scissions / fusions (proxy par l'agregat ancien)
cw_split_df <- tibble::tribble(
  ~from,  ~to,    ~weight, ~type,
  "PL12", "PL91", 1,       "scission (proxy agregat ancien)",
  "PL12", "PL92", 1,       "scission (proxy agregat ancien)",
  "IE01", "IE04", 1,       "scission (proxy agregat ancien)",
  "IE02", "IE05", 1,       "scission (proxy agregat ancien)",
  "IE01", "IE06", 0.5,     "fusion (poids 0.5)",
  "IE02", "IE06", 0.5,     "fusion (poids 0.5)",
  "LT00", "LT01", 1,       "scission (proxy agregat ancien)",
  "LT00", "LT02", 1,       "scission (proxy agregat ancien)",
  "HU10", "HU11", 1,       "scission (proxy agregat ancien)",
  "HU10", "HU12", 1,       "scission (proxy agregat ancien)",
  "HR04", "HR02", 1,       "scission (proxy agregat ancien)",
  "HR04", "HR05", 1,       "scission (proxy agregat ancien)",
  "HR04", "HR06", 1,       "scission (proxy agregat ancien)",
  "PT16", "PT19", 1,       "scission (proxy agregat ancien)",
  "PT16", "PT1D", 0.5,     "fusion (poids 0.5)",
  "PT17", "PT1A", 1,       "scission (proxy agregat ancien)",
  "PT17", "PT1B", 1,       "scission (proxy agregat ancien)",
  "PT17", "PT1D", 0.5,     "fusion (poids 0.5)",
  "PT18", "PT1C", 1,       "scission (proxy agregat ancien)"
)
crosswalk <- dplyr::bind_rows(cw_rename_df, cw_split_df) |>
  dplyr::filter(from %in% unique(unlist(lapply(raw, function(x) x$geo))),
                to %in% regions)
readr::write_excel_csv(crosswalk, file.path(dir_proc, "crosswalk_nuts2024.csv"))

# Diagnostic : codes 4 caracteres des tables non cibles qui ne sont ni dans
# l'univers NUTS 2024, ni dans la correspondance, ni extra-regio/ultra-periph.
for (nm in c("pop", "jan", "edu", "rd", "hrst")) {
  g4 <- unique(raw[[nm]]$geo[raw[[nm]]$time %in% YEARS & nchar(raw[[nm]]$geo) == 4])
  inconnus <- setdiff(g4, c(regions, crosswalk$from))
  inconnus <- inconnus[!grepl("ZZ$", inconnus) & !grepl(EXCLUDE_RE, inconnus)]
  if (length(inconnus) > 0)
    message("  [info] ", nm, " : codes 4 car. ignores (hors univers, absents de la correspondance) : ",
            paste(inconnus, collapse = ", "))
}

# =============================================================================
# 4. FONCTIONS D'HARMONISATION ET D'IMPUTATION
# =============================================================================
# Regles (appliquees variable par variable, sur l'univers ordonne 'regions') :
#   1. valeur directe NUTS 2024 (source "raw") ;
#   2. a defaut, correspondance ancien code -> NUTS 2024 (source "crosswalk") ;
#   3. region sans aucune observation : serie du parent NUTS 1, sinon NUTS 0
#      (source "parent") -- Cas R&D : NUTS 1 pour les Pays-Bas (toutes les
#      regions NL), national (DK0) pour le Danemark ;
#   4. lacunes interieures d'une region : interpolation lineaire ("interp") ;
#   5. lacunes aux bornes : valeur du parent NUTS 1/NUTS 0 si disponible
#      ("parent"), sinon report de la valeur observee la plus proche ("carry").
# Toutes les cellules imputees sont comptees dans 03_imputation_summary.csv.

fill_basic <- function(years, val) {
  # interpolation lineaire interieure + report aux bornes (sans parent)
  n <- length(years); obs <- which(!is.na(val))
  if (length(obs) == 0) return(rep(NA_real_, n))
  out <- val; first <- min(obs); last <- max(obs)
  if (length(obs) >= 2 && last > first + 1) {
    ii <- which(is.na(out) & seq_len(n) > first & seq_len(n) < last)
    if (length(ii) > 0)
      out[ii] <- stats::approx(years[obs], val[obs], xout = years[ii], rule = 1)$y
  }
  if (first > 1) out[seq_len(n) < first] <- val[first]
  if (last < n)  out[seq_len(n) > last]  <- val[last]
  out
}

fill_region <- function(years, val, src, parent_val = NULL) {
  # val : vecteur aligne sur years (NA = manquant) ; src : source (NA si manquant)
  n <- length(years); obs <- which(!is.na(val))
  first <- min(obs); last <- max(obs)
  # (a) lacunes interieures : interpolation lineaire
  ii <- which(is.na(val) & seq_len(n) > first & seq_len(n) < last)
  for (i in ii) {
    lo <- max(obs[obs < i]); hi <- min(obs[obs > i])
    val[i] <- val[lo] + (val[hi] - val[lo]) * (years[i] - years[lo]) / (years[hi] - years[lo])
    src[i] <- "interp"
  }
  # (b) lacunes aux bornes : parent si disponible, sinon report
  ii <- which(is.na(val))
  for (i in ii) {
    if (!is.null(parent_val) && !is.na(parent_val[i])) {
      val[i] <- parent_val[i]; src[i] <- "parent"
    } else {
      j <- if (i < first) first else last
      val[i] <- val[j]; src[i] <- "carry"
    }
  }
  list(val = val, src = src)
}

harmonise_series <- function(dat, varname, years, universe, crosswalk) {
  # dat : tibble(geo, time, values) deja filtre sur la variable voulue
  d <- dat |>
    dplyr::filter(!is.na(values), time %in% years) |>
    dplyr::transmute(geo, year = as.integer(time), values)
  # 1) valeurs directes
  direct <- d |>
    dplyr::filter(geo %in% universe) |>
    dplyr::transmute(geo, year, value = values, source = "raw")
  # 2) valeurs par correspondance (moyenne ponderee des sources disponibles)
  cw <- crosswalk |> dplyr::filter(from %in% d$geo, to %in% universe)
  xw <- d |>
    dplyr::inner_join(cw, by = c("geo" = "from"), relationship = "many-to-many") |>
    dplyr::group_by(to, year) |>
    dplyr::summarise(value = sum(values * weight) / sum(weight), .groups = "drop") |>
    dplyr::anti_join(direct, by = c("to" = "geo", "year")) |>
    dplyr::transmute(geo = to, year, value, source = "crosswalk")
  obs <- dplyr::bind_rows(direct, xw)
  # series parentes (NUTS 1 = 3 caracteres, NUTS 0 = 2 caracteres)
  parent_vec <- function(code) {
    pdat <- d[d$geo == code, ]
    if (nrow(pdat) == 0) return(NULL)
    v <- rep(NA_real_, length(years))
    v[match(pdat$year, years)] <- pdat$values
    fill_basic(years, v)
  }
  out <- vector("list", length(universe))
  for (k in seq_along(universe)) {
    g <- universe[k]
    v <- rep(NA_real_, length(years)); s <- rep(NA_character_, length(years))
    sub <- obs[obs$geo == g, , drop = FALSE]
    if (nrow(sub) > 0) {
      idx <- match(sub$year, years)
      v[idx] <- sub$value; s[idx] <- sub$source
    }
    pv <- parent_vec(substr(g, 1, 3)); if (is.null(pv)) pv <- parent_vec(substr(g, 1, 2))
    if (all(is.na(v))) {
      if (is.null(pv)) stop("Aucune donnee ni parent NUTS 1/0 pour ", g, " (", varname, ")")
      v <- pv; s <- rep("parent", length(years))
    } else {
      res <- fill_region(years, v, s, parent_val = pv)
      v <- res$val; s <- res$src
    }
    if (anyNA(v) || anyNA(s)) stop("Lacune non imputee pour ", g, " (", varname, ")")
    out[[k]] <- tibble::tibble(geo = g, year = years, value = v, source = s)
  }
  long <- dplyr::bind_rows(out) |> dplyr::arrange(geo, year)
  summ <- long |>
    dplyr::count(source, name = "n") |>
    dplyr::mutate(variable = varname, pct = 100 * n / sum(n)) |>
    dplyr::select(variable, source, n, pct)
  list(long = long, summary = summ)
}

# =============================================================================
# 5. CONSTRUCTION DES VARIABLES SUR LA GRILLE 236 x 21
# =============================================================================
message("\n== 5. Harmonisation des variables ==")
imp_summaries <- list()
sources_long  <- list()

add_h <- function(res, varname) {
  imp_summaries[[varname]] <<- res$summary
  sources_long[[varname]] <<- res$long |> dplyr::transmute(geo, year, variable = varname, source)
  res$long
}

# --- 5.1 Croissance du PIB reel (volume, %) : nama_10r_2gvagr, B1GQ / PCH_PRE
growth_h <- add_h(harmonise_series(
  raw$growth |> dplyr::filter(na_item == "B1GQ", unit == "PCH_PRE") |>
    dplyr::transmute(geo, time, values),
  "growth", YEARS, regions, crosswalk), "growth") |>
  dplyr::rename(growth = value)

# --- 5.2 PIB par habitant (EUR courants) : nama_10r_2gdp, unit = EUR_HAB
#     - RO 2002-2011 : EUR_HAB absent -> PIB (MIO_EUR) * 1e6 / population (JAN)
#     - BE 2000-2002 : EUR_HAB et MIO_EUR absents -> report de la valeur 2003
gdp_eur_raw <- raw$gdp |> dplyr::filter(unit == "EUR_HAB") |>
  dplyr::transmute(geo, year = time, eur = values)
gdp_mio_raw <- raw$gdp |> dplyr::filter(unit == "MIO_EUR") |>
  dplyr::transmute(geo, year = time, mio = values)
jan_raw <- raw$jan |> dplyr::transmute(geo, year = time, jan = values)

gdp_pc_grid <- tidyr::expand_grid(geo = regions, year = YEARS_EXT) |>
  dplyr::left_join(gdp_eur_raw, by = c("geo", "year")) |>
  dplyr::left_join(gdp_mio_raw, by = c("geo", "year")) |>
  dplyr::left_join(jan_raw, by = c("geo", "year")) |>
  dplyr::mutate(
    value  = dplyr::if_else(!is.na(eur), eur,
                            dplyr::if_else(!is.na(mio) & !is.na(jan), 1e6 * mio / jan, NA_real_)),
    source = dplyr::case_when(!is.na(eur) ~ "raw",
                              !is.na(value) ~ "computed_mio_jan",
                              TRUE ~ NA_character_)
  )

# lissage intra-regional (interpolation interieure, report aux bornes)
fill_grid <- function(df, years, value_col = "value", src_col = "source") {
  yr <- sort(unique(df$year))
  dplyr::bind_rows(lapply(split(df, df$geo), function(x) {
    x <- x[order(x$year), ]
    res <- fill_region(yr, x[[value_col]], x[[src_col]], parent_val = NULL)
    x[[value_col]] <- res$val; x[[src_col]] <- res$src; x
  })) |> dplyr::arrange(geo, year)
}
gdp_pc_long <- fill_grid(gdp_pc_grid, YEARS_EXT)
if (anyNA(gdp_pc_long$value)) stop("PIB par habitant : lacunes non imputees.")
sources_long[["gdp_pc"]] <- gdp_pc_long |> dplyr::transmute(geo, year, variable = "gdp_pc", source)
imp_summaries[["gdp_pc"]] <- gdp_pc_long |> dplyr::count(source, name = "n") |>
  dplyr::mutate(variable = "gdp_pc", pct = 100 * n / sum(n)) |>
  dplyr::select(variable, source, n, pct)
message("  PIB/hab : cellules calculees (MIO_EUR/JAN) = ",
        sum(gdp_pc_long$source == "computed_mio_jan"),
        " ; interpolees = ", sum(gdp_pc_long$source == "interp"))

# --- 5.3 Taux d'investissement : FBCF / PIB (MIO_EUR / MIO_EUR, en %)
#     BE 2000-2002 : numerateur et denominateur absents -> report de la valeur 2003
inv_grid <- tidyr::expand_grid(geo = regions, year = YEARS_EXT) |>
  dplyr::left_join(raw$gfcf |> dplyr::filter(sector == "S1", currency == "MIO_EUR",
                                             nace_r2 == "TOTAL") |>
                     dplyr::transmute(geo, year = time, gfcf = values),
                   by = c("geo", "year")) |>
  dplyr::left_join(gdp_mio_raw, by = c("geo", "year")) |>
  dplyr::mutate(value = 100 * gfcf / mio,
                source = dplyr::if_else(!is.na(value), "raw", NA_character_))
inv_long <- fill_grid(inv_grid, YEARS_EXT) |>
  dplyr::rename(inv = value, source_inv = source)
if (anyNA(inv_long$inv)) stop("Taux d'investissement : lacunes non imputees.")
sources_long[["inv"]] <- inv_long |> dplyr::transmute(geo, year, variable = "inv", source = source_inv)
imp_summaries[["inv"]] <- inv_long |> dplyr::count(source_inv, name = "n") |>
  dplyr::mutate(variable = "inv", pct = 100 * n / sum(n)) |>
  dplyr::select(variable, source = source_inv, n, pct)

# --- 5.4 Croissance de la population : demo_r_gind3, GROWRT (pour 1 000)
#     n_it = GROWRT / 1000 (decimal) ; pop = ln(0,05 + n_it) (Mankiw et al., 1992)
#     Domaine de definition : ln(0,05 + n_it) n'est defini que si n_it > -0,05.
#     Onze valeurs officielles de GROWRT sont inferieures a -40 pour mille
#     (BG31, BG32, BG42 en 2001 ; PL61, PL62, PL72, PL81, PL82, PL84 et PT15 en
#     2020 ; RO42 en 2021). Pour le regresseur uniquement, n_it est plafonne a
#     -0,04 (0,05 + n >= 0,01) ; la croissance g_it et la colonne n gardent la
#     valeur brute. Drapeau pop_capped pour tracabilite.
POP_N_FLOOR <- -0.04
pop_h <- add_h(harmonise_series(
  raw$pop |> dplyr::filter(indic_de == "GROWRT") |> dplyr::transmute(geo, time, values),
  "pop", YEARS, regions, crosswalk), "pop") |>
  dplyr::transmute(geo, year, popg = value / 10, n = value / 1000,
                   n_capped = pmax(value / 1000, POP_N_FLOOR),
                   pop = log(0.05 + pmax(value / 1000, POP_N_FLOOR)),
                   pop_capped = as.integer(value / 1000 < POP_N_FLOOR))
n_capped_cells <- sum(pop_h$pop_capped)
message("  Croissance de la population : ", n_capped_cells,
        " cellule(s) sous -40 pour mille plafonnee(s) a -0,04 dans ln(0,05 + n) : ",
        paste(pop_h$geo[pop_h$pop_capped == 1L], pop_h$year[pop_h$pop_capped == 1L],
              sep = "-", collapse = ", "))

# --- 5.5 Population au 1er janvier (pour ponderations et dispersion ponderee)
jan_h <- add_h(harmonise_series(
  raw$jan |> dplyr::filter(indic_de == "JAN") |> dplyr::transmute(geo, time, values),
  "jan", YEARS_EXT, regions, crosswalk), "jan") |>
  dplyr::rename(jan = value)

# --- 5.6 Education : edat_lfse_04, 25-64 ans, diplomes du superieur (%)
edu_h <- add_h(harmonise_series(
  raw$edu |> dplyr::filter(sex == "T", age == "Y25-64", isced11 == "ED5-8", unit == "PC") |>
    dplyr::transmute(geo, time, values),
  "edu", YEARS, regions, crosswalk), "edu") |>
  dplyr::rename(edu = value)

# --- 5.7 R&D : rd_e_gerdreg, depenses de R&D / PIB (%)
#     Interpolation lineaire des annees manquantes (souvent bisannuelles) ;
#     parent NUTS 1 pour les Pays-Bas, national pour le Danemark.
rd_h <- add_h(harmonise_series(
  raw$rd |> dplyr::filter(sectperf == "TOTAL", unit == "PC_GDP") |>
    dplyr::transmute(geo, time, values),
  "rd", YEARS, regions, crosswalk), "rd") |>
  dplyr::rename(rd = value)

# --- 5.8 Alternative annuelle pour la R&D : hrst_st_rcat, HRST (% population)
hrst_h <- add_h(harmonise_series(
  raw$hrst |> dplyr::filter(category == "HRST", unit == "PC_POP") |>
    dplyr::transmute(geo, time, values),
  "hrst", YEARS, regions, crosswalk), "hrst") |>
  dplyr::rename(hrst = value)

imputation_summary <- dplyr::bind_rows(imp_summaries)
readr::write_excel_csv(imputation_summary, file.path(dir_tab, "03_imputation_summary.csv"))
message("  Synthese des sources (03_imputation_summary.csv) :")
print(as.data.frame(imputation_summary |>
                      dplyr::mutate(pct = round(pct, 1)) |>
                      tidyr::pivot_wider(id_cols = variable, names_from = source,
                                         values_from = c(n, pct), values_fill = 0)))

# =============================================================================
# 6. PANEL CYLINDRE 2001-2021
# =============================================================================
message("\n== 6. Assemblage du panel cylindre ==")
panel <- tidyr::expand_grid(geo = regions, year = YEARS) |>
  dplyr::left_join(growth_h, by = c("geo", "year")) |>
  dplyr::left_join(pop_h, by = c("geo", "year")) |>
  dplyr::left_join(edu_h, by = c("geo", "year")) |>
  dplyr::left_join(rd_h, by = c("geo", "year")) |>
  dplyr::left_join(hrst_h, by = c("geo", "year")) |>
  dplyr::left_join(inv_long |> dplyr::filter(year %in% YEARS) |> dplyr::select(geo, year, inv),
                   by = c("geo", "year")) |>
  # PIB par habitant de l'annee t (niveau) et de l'annee t-1 (condition initiale)
  dplyr::left_join(gdp_pc_long |> dplyr::filter(year %in% YEARS) |>
                     dplyr::transmute(geo, year, gdp_pc = value), by = c("geo", "year")) |>
  dplyr::left_join(gdp_pc_long |> dplyr::filter(year %in% (YEAR_MIN - 1L):(YEAR_MAX - 1L)) |>
                     dplyr::transmute(geo, year = year + 1L, lny0 = log(value)),
                   by = c("geo", "year")) |>
  # croissance du PIB reel par habitant (decimal) : (croissance PIB reel - croissance pop) / 100
  dplyr::mutate(g = (growth - popg) / 100,
                post2014 = as.integer(year >= 2014L)) |>
  dplyr::left_join(jan_h |> dplyr::select(geo, year, jan), by = c("geo", "year")) |>
  dplyr::mutate(.ord = match(geo, regions)) |>
  dplyr::arrange(.ord, year) |>
  dplyr::select(-.ord) |>
  dplyr::select(geo, year, g, lny0, inv, pop, popg, n, n_capped, pop_capped,
                edu, rd, hrst, post2014, growth, gdp_pc, jan)

vars_model <- c("lny0", "inv", "pop", "edu", "rd")
stopifnot(nrow(panel) == length(regions) * length(YEARS),
          identical(unique(panel$geo), regions),
          all(table(panel$geo) == length(YEARS)),
          all(table(panel$year) == length(regions)))
if (anyNA(panel[, c("g", vars_model, "hrst", "post2014", "gdp_pc", "jan")]))
  stop("Le panel contient encore des valeurs manquantes : ",
       paste(names(which(colSums(is.na(panel)) > 0)), collapse = ", "))
message(sprintf("  Panel cylindre : %d regions x %d annees = %d observations, sans valeur manquante.",
                length(regions), length(YEARS), nrow(panel)))

panel_sources <- dplyr::bind_rows(sources_long) |>
  dplyr::filter(year %in% YEARS) |>
  tidyr::pivot_wider(names_from = variable, values_from = source, names_prefix = "src_") |>
  dplyr::mutate(.ord = match(geo, regions)) |>
  dplyr::arrange(.ord, year) |> dplyr::select(-.ord)

# =============================================================================
# 7. MATRICE DE POIDS SPATIAUX W (k plus proches voisins, EPSG:3035)
# =============================================================================
message("\n== 7. Matrice de poids spatiaux W ==")
stopifnot(identical(nuts2$NUTS_ID, regions))          # MEME ORDRE panel / carte
coords <- sf::st_coordinates(sf::st_centroid(sf::st_geometry(nuts2)))
rownames(coords) <- regions

make_w <- function(coords, k) {
  nb <- spdep::knn2nb(spdep::knearneigh(coords, k = k))
  # etiqueter les regions dans l'ordre exact de 'regions' (celui du panel)
  attr(nb, "region.id") <- rownames(coords)
  spdep::nb2listw(nb, style = "W", zero.policy = FALSE)
}
ks <- c(K_MAIN, K_ROBUST)
W_list <- lapply(setNames(ks, paste0("W", ks)), function(k) make_w(coords, k))
W5 <- W_list[[paste0("W", K_MAIN)]]

# Verifications : ordre, ligne-normalisation, absence d'ilot et d'auto-voisin
for (nm in names(W_list)) {
  w <- W_list[[nm]]
  Wm <- spdep::listw2mat(w)
  stopifnot(identical(rownames(Wm), regions), identical(colnames(Wm), regions),
            all(abs(rowSums(Wm) - 1) < 1e-12), all(diag(Wm) == 0),
            !any(lengths(w$neighbours) == 0L))
  message(sprintf("  %s : k=%d, card(voisins) min=%d max=%d, lignes somme=1, aucune ile.",
                  nm, as.integer(sub("W", "", nm)), min(lengths(w$neighbours)),
                  max(lengths(w$neighbours))))
}
# Export des liens k=5 (controle de l'ordre des regions)
W5m <- spdep::listw2mat(W_list[[paste0("W", K_MAIN)]])
edges5 <- do.call(rbind, lapply(regions, function(g) {
  j <- which(W5m[g, ] > 0)
  tibble::tibble(geo = g, rank = seq_along(j), voisin = regions[j], poids = W5m[g, j])
}))
readr::write_excel_csv(edges5, file.path(dir_proc, "weights_knn5_edges.csv"))

# Distance moyenne aux k voisins (diagnostic)
nn_dist <- function(coords, k) {
  out <- vapply(seq_len(nrow(coords)), function(i) {
    d <- sqrt((coords[, 1] - coords[i, 1])^2 + (coords[, 2] - coords[i, 2])^2)
    mean(sort(d)[2:(k + 1)])
  }, numeric(1))
  c(min = min(out), median = median(out), max = max(out))
}
message("  Distance moyenne aux k voisins (km) :")
print(round(rbind(k4 = nn_dist(coords, 4), k5 = nn_dist(coords, 5), k6 = nn_dist(coords, 6),
                   k10 = nn_dist(coords, 10)) / 1000, 1))

# =============================================================================
# 8. SAUVEGARDE DES OBJETS
# =============================================================================
meta <- list(root = ROOT, years = YEARS, years_ext = YEARS_EXT, regions = regions,
             k_main = K_MAIN, k_robust = K_ROBUST, nuts_year = NUTS_YEAR,
             vars_model = vars_model, exclude_re = EXCLUDE_RE, eu27 = EU27,
             date_run = format(Sys.time(), "%Y-%m-%d %H:%M:%S"))
saveRDS(panel, file.path(dir_proc, "panel.rds"))
saveRDS(panel_sources, file.path(dir_proc, "panel_sources.rds"))
saveRDS(list(listw = W_list, coords = coords, regions = regions),
        file.path(dir_proc, "weights.rds"))
saveRDS(crosswalk, file.path(dir_proc, "crosswalk.rds"))
saveRDS(meta, file.path(dir_proc, "meta.rds"))
readr::write_excel_csv(panel, file.path(dir_proc, "panel_2001_2021.csv"))

# =============================================================================
# 9. STATISTIQUES DESCRIPTIVES
# =============================================================================
message("\n== 9. Statistiques descriptives ==")
desc_one <- function(df, var, label, digits = 2) {
  x <- df[[var]]; gm <- tapply(x, df$geo, mean)
  tibble::tibble(Variable = label, N = length(x), Moyenne = mean(x), `Ecart-type` = sd(x),
                 Min = min(x), Q1 = unname(quantile(x, 0.25)), Mediane = median(x),
                 Q3 = unname(quantile(x, 0.75)), Max = max(x),
                 `Ecart-type inter` = sd(gm), `Ecart-type intra` = sd(x - gm[df$geo]),
                 digits = digits)
}
desc <- dplyr::bind_rows(
  desc_one(panel |> dplyr::mutate(g_pct = 100 * g), "g_pct", "Croissance PIB reel/hab. g (%)", 2),
  desc_one(panel, "gdp_pc", "PIB par habitant (EUR courants)", 0),
  desc_one(panel, "lny0", "ln PIB/hab. initial (t-1)", 3),
  desc_one(panel, "inv", "Investissement FBCF/PIB (%)", 2),
  desc_one(panel, "popg", "Croissance population (%)", 2),
  desc_one(panel, "pop", "ln(0,05 + n_it)", 3),
  desc_one(panel, "edu", "Education superieure 25-64 (%)", 2),
  desc_one(panel, "rd", "R&D / PIB (%)", 2),
  desc_one(panel, "hrst", "HRST (% population, robustesse)", 2)
)
num_cols <- c("Moyenne", "Ecart-type", "Min", "Q1", "Mediane", "Q3", "Max",
              "Ecart-type inter", "Ecart-type intra")
desc_out <- desc |> dplyr::select(-digits)
desc_out[num_cols] <- lapply(desc_out[num_cols], function(z) round(z, 3))
readr::write_excel_csv(desc_out, file.path(dir_tab, "04_descriptive_stats.csv"))
desc_tex <- desc[, c("Variable", "N", num_cols)]
desc_tex$Variable <- tex_escape(desc_tex$Variable)
for (cc in num_cols) {
  desc_tex[[cc]] <- vapply(seq_len(nrow(desc)), function(i) {
    d <- desc$digits[i]
    if (cc %in% c("Ecart-type", "Ecart-type inter", "Ecart-type intra")) d <- max(2, d)
    fmt(desc[[cc]][i], digits = d)
  }, character(1))
}
desc_tex$N <- as.character(desc$N)
write_tex_table(desc_tex, file.path(dir_tab, "04_descriptive_stats.tex"),
                caption = "Statistiques descriptives du panel cylindre (236 regions NUTS 2, 2001-2021).",
                label = "tab:descriptives", size = "\\scriptsize", resize = TRUE,
                note = "g : croissance du PIB reel par habitant en pourcentage (croissance du PIB en volume moins croissance de la population). PIB/hab. en euros courants. Ecart-type inter = ecart-type des moyennes regionales ; intra = ecart-type des ecarts a la moyenne regionale. Sources : Eurostat, calculs de l'auteur.")
print(as.data.frame(desc_out[, c("Variable", "N", "Moyenne", "Ecart-type", "Min", "Max")]))

# =============================================================================
# 10. CONVERGENCE SIGMA (DISPERSION DU REVENU)
# =============================================================================
message("\n== 10. Convergence sigma ==")
sigma_df <- gdp_pc_long |>
  dplyr::filter(year %in% YEARS_EXT) |>
  dplyr::left_join(jan_h |> dplyr::transmute(geo, year, jan_w = jan), by = c("geo", "year")) |>
  dplyr::mutate(lv = log(value)) |>
  dplyr::group_by(year) |>
  dplyr::summarise(
    sigma_log   = sd(lv),
    sigma_log_w = sqrt(sum(jan_w * (lv - sum(jan_w * lv) / sum(jan_w))^2) / sum(jan_w)),
    cv          = sd(value) / mean(value),
    cv_w        = sqrt(sum(jan_w * (value - sum(jan_w * value) / sum(jan_w))^2) / sum(jan_w)) /
                  (sum(jan_w * value) / sum(jan_w)),
    mean_log    = mean(lv),
    .groups = "drop"
  )
readr::write_excel_csv(sigma_df, file.path(dir_tab, "05_sigma_convergence.csv"))
sig_long <- sigma_df |>
  dplyr::select(year, `Sigma (non pondere)` = sigma_log,
                `Sigma (pondere pop.)` = sigma_log_w,
                `CV (non pondere)` = cv, `CV (pondere pop.)` = cv_w) |>
  tidyr::pivot_longer(-year, names_to = "Mesure", values_to = "Valeur") |>
  dplyr::mutate(Type = ifelse(grepl("^Sigma", Mesure), "Ecart-type de ln(PIB/hab.)",
                              "Coefficient de variation"))
p_sigma <- ggplot(sig_long, aes(x = year, y = Valeur, colour = Mesure)) +
  geom_vline(xintercept = 2008, linetype = "dashed", colour = "grey55", linewidth = 0.3) +
  geom_line(linewidth = 0.7) + geom_point(size = 1.2) +
  facet_wrap(~ Type, scales = "free_y") +
  scale_colour_manual(values = c("Sigma (non pondere)" = "#1b6ca8",
                                 "Sigma (pondere pop.)" = "#d1495b",
                                 "CV (non pondere)" = "#1b6ca8",
                                 "CV (pondere pop.)" = "#d1495b")) +
  labs(title = "Convergence sigma des regions europeennes (NUTS 2, 2000-2021)",
       subtitle = "Dispersion du PIB par habitant (EUR courants) ; trait vertical : 2008",
       x = NULL, y = NULL, colour = NULL,
       caption = "Source : Eurostat (nama_10r_2gdp), calculs de l'auteur. 236 regions UE27 hors ultrapheripheriques.") +
  theme_minimal(base_size = 10) + theme(legend.position = "bottom")
save_plot(p_sigma, "fig03_sigma_convergence", 9, 4.2)
cat("  Sigma log (2000 -> 2021) :", round(sigma_df$sigma_log[sigma_df$year == 2000], 3),
    "->", round(sigma_df$sigma_log[sigma_df$year == 2021], 3), "\n")

# =============================================================================
# 11. CARTOGRAPHIE (PIB/hab. et croissance moyenne) -- attribution obligatoire
# =============================================================================
message("\n== 11. Cartes ==")
map_gdp <- dplyr::bind_rows(
  nuts2 |> dplyr::left_join(gdp_pc_long |> dplyr::filter(year == 2001L) |>
                              dplyr::select(geo, gdp_pc = value),
                            by = c("NUTS_ID" = "geo")) |> dplyr::mutate(Annee = "2001"),
  nuts2 |> dplyr::left_join(gdp_pc_long |> dplyr::filter(year == 2021L) |>
                              dplyr::select(geo, gdp_pc = value),
                            by = c("NUTS_ID" = "geo")) |> dplyr::mutate(Annee = "2021")
)
lim_gdp <- range(map_gdp$gdp_pc, na.rm = TRUE)
p_map <- ggplot(map_gdp) +
  geom_sf(aes(fill = gdp_pc), colour = "white", linewidth = 0.03) +
  facet_wrap(~ Annee, nrow = 1) +
  scale_fill_viridis_c(option = "plasma", limits = lim_gdp,
                       labels = function(b) format(b, big.mark = " ", scientific = FALSE),
                       name = "PIB/hab.\n(EUR courants)") +
  labs(title = "PIB par habitant des regions NUTS 2 de l'UE27, 2001 et 2021",
       subtitle = "Projection EPSG:3035 ; 236 regions, hors regions ultrapheripheriques",
       caption = paste0(CREDIT, "\n",
                        "Source : Eurostat (nama_10r_2gdp), contours GISCO NUTS 2024 ; calculs de l'auteur.")) +
  theme_void(base_size = 10) +
  theme(plot.caption = element_text(hjust = 0, size = 7.5),
        plot.title = element_text(face = "bold"),
        legend.position = "right")
save_plot(p_map, "fig01_carte_pib_par_habitant", 11, 6.2)

growth_map <- nuts2 |>
  dplyr::left_join(panel |> dplyr::group_by(geo) |>
                     dplyr::summarise(g_mean = 100 * mean(g), .groups = "drop"),
                   by = c("NUTS_ID" = "geo"))
p_map2 <- ggplot(growth_map) +
  geom_sf(aes(fill = g_mean), colour = "white", linewidth = 0.03) +
  scale_fill_viridis_c(option = "viridis", name = "Croissance\nmoyenne (%)") +
  labs(title = "Croissance moyenne annuelle du PIB reel par habitant, 2001-2021",
       subtitle = "Moyenne regionale de g_it = croissance du PIB en volume - croissance de la population",
       caption = paste0(CREDIT, "\n",
                        "Source : Eurostat (nama_10r_2gvagr, demo_r_gind3), contours GISCO NUTS 2024 ; calculs de l'auteur.")) +
  theme_void(base_size = 10) +
  theme(plot.caption = element_text(hjust = 0, size = 7.5),
        plot.title = element_text(face = "bold"))
save_plot(p_map2, "fig02_carte_croissance_moyenne", 9, 7)

# =============================================================================
# 12. AUTOCORRELATION SPATIALE GLOBALE (MORAN I) ET LOCALE (LISA)
# =============================================================================
message("\n== 12. Moran global et LISA ==")
# Vecteur annuel dans l'ordre EXACT de W (regions)
year_vec <- function(df, value, yr) {
  sub <- df[df$year == yr, , drop = FALSE]
  v <- rep(NA_real_, length(regions))
  v[match(sub$geo, regions)] <- sub[[value]]
  if (anyNA(v)) stop("Vecteur annuel incomplet pour ", value, " en ", yr)
  v
}
lny_level <- panel |> dplyr::transmute(geo, year, lny = log(gdp_pc))

moran_one <- function(x, listw) {
  mt <- spdep::moran.test(x, listw, randomisation = TRUE, alternative = "two.sided",
                          zero.policy = FALSE)
  tibble::tibble(I = unname(mt$estimate["Moran I statistic"]),
                 EI = unname(mt$estimate["Expectation"]),
                 sd_null = sqrt(unname(mt$estimate["Variance"])),
                 z = unname(mt$statistic), p_value = mt$p.value)
}
moran_global <- dplyr::bind_rows(lapply(YEARS, function(yr) {
  dplyr::bind_rows(
    moran_one(year_vec(panel, "g", yr), W5) |> dplyr::mutate(year = yr, variable = "Croissance g_it"),
    moran_one(year_vec(lny_level, "lny", yr), W5) |> dplyr::mutate(year = yr, variable = "ln PIB/hab.")
  )
})) |> dplyr::select(variable, year, I, EI, sd_null, z, p_value)
readr::write_excel_csv(moran_global, file.path(dir_tab, "06_moran_global.csv"))
print(as.data.frame(moran_global |> dplyr::filter(year %in% c(2001, 2008, 2014, 2021)) |>
                      dplyr::mutate(dplyr::across(c(I, z), ~ round(.x, 3)), p_value = signif(p_value, 3))))

p_moran <- ggplot(moran_global, aes(x = year, y = I)) +
  geom_hline(aes(yintercept = EI), linetype = "dashed", colour = "grey50") +
  geom_ribbon(aes(ymin = EI - 1.96 * sd_null, ymax = EI + 1.96 * sd_null),
              fill = "grey80", alpha = 0.5) +
  geom_line(colour = "#1b6ca8", linewidth = 0.7) + geom_point(colour = "#1b6ca8", size = 1.3) +
  facet_wrap(~ variable, scales = "free_y") +
  labs(title = "Indice de Moran global annuel (W : 5 plus proches voisins, ligne normalisee)",
       subtitle = "Bande grise : intervalle de confiance a 95 % sous l'hypothese d'absence d'autocorrelation spatiale",
       x = NULL, y = "Moran I",
       caption = "Source : Eurostat, calculs de l'auteur. 236 regions NUTS 2, 2001-2021.") +
  theme_minimal(base_size = 10)
save_plot(p_moran, "fig04_moran_I_annuel", 9, 4)

# --- Nuage de Moran : log PIB/hab. 2021 et croissance moyenne 2001-2021 ------
moran_scatter_df <- function(x, label) {
  z <- x - mean(x)
  wz <- as.numeric(spdep::lag.listw(W5, z))
  tibble::tibble(geo = regions, z = z, wz = wz, panel = label,
                 quadrant = dplyr::case_when(z >= 0 & wz >= 0 ~ "HH",
                                             z < 0 & wz < 0 ~ "LL",
                                             z >= 0 & wz < 0 ~ "HL",
                                             TRUE ~ "LH"))
}
x_lny21 <- year_vec(lny_level, "lny", 2021L)
x_gmean <- year_vec(panel |> dplyr::group_by(geo) |>
                      dplyr::summarise(g_mean = mean(g), .groups = "drop") |>
                      dplyr::mutate(year = 2021L), "g_mean", 2021L)
sc_df <- dplyr::bind_rows(
  moran_scatter_df(x_lny21, "ln PIB/hab., 2021"),
  moran_scatter_df(x_gmean, "Croissance moyenne g, 2001-2021")
)
sc_df$panel <- factor(sc_df$panel, levels = c("ln PIB/hab., 2021", "Croissance moyenne g, 2001-2021"))
i_lab <- sc_df |> dplyr::group_by(panel) |>
  dplyr::summarise(I = sum(z * wz) / sum(z^2), EI = -1 / (length(z) - 1), .groups = "drop")
lab_pts <- sc_df |> dplyr::group_by(panel) |>
  dplyr::slice_max(order_by = abs(z), n = 4) |> dplyr::ungroup()
p_scatter <- ggplot(sc_df, aes(x = z, y = wz)) +
  geom_hline(yintercept = 0, colour = "grey60", linewidth = 0.3) +
  geom_vline(xintercept = 0, colour = "grey60", linewidth = 0.3) +
  geom_point(aes(colour = quadrant), size = 0.9, alpha = 0.8) +
  geom_abline(data = i_lab, aes(intercept = 0, slope = I), colour = "black", linewidth = 0.6) +
  geom_text(data = i_lab, aes(x = -Inf, y = Inf,
                              label = paste0("I = ", sprintf("%.3f", I), "\nE[I] = ", sprintf("%.3f", EI))),
            hjust = -0.05, vjust = 1.2, size = 3, inherit.aes = FALSE) +
  geom_text(data = lab_pts, aes(label = geo), size = 2, vjust = -0.6, check_overlap = TRUE) +
  facet_wrap(~ panel, scales = "free") +
  scale_colour_manual(values = c(HH = "#d1495b", LL = "#1b6ca8", HL = "#e9a03b", LH = "#4f9d69")) +
  labs(title = "Nuages de Moran (variables centrees ; pente = indice de Moran I)",
       subtitle = "HH : forte valeur / voisins forts ; LL : faible / voisins faibles ; HL et LH : cas atypiques",
       x = "Variable centree (z)", y = "Decalage spatial Wz", colour = "Quadrant",
       caption = "W : 5 plus proches voisins (centroides EPSG:3035), lignes normalisees. Source : Eurostat, calculs de l'auteur.") +
  theme_minimal(base_size = 10) + theme(legend.position = "bottom")
save_plot(p_scatter, "fig05_moran_scatter", 10, 4.8)

# --- LISA (I_i local) ---------------------------------------------------------
lisa_one <- function(x, label) {
  z <- x - mean(x); wz <- as.numeric(spdep::lag.listw(W5, z))
  lm <- spdep::localmoran(x, W5, alternative = "two.sided", zero.policy = FALSE)
  Ii <- lm[, 1]; p <- lm[, ncol(lm)]
  tibble::tibble(geo = regions, z = z, wz = wz, Ii = Ii,
                 p_value = p, p_adj_BH = p.adjust(p, method = "BH"),
                 cluster = dplyr::case_when(
                   p >= 0.05 ~ "Non significatif",
                   z > 0 & wz > 0 ~ "High-High",
                   z < 0 & wz < 0 ~ "Low-Low",
                   z > 0 & wz < 0 ~ "High-Low",
                   TRUE ~ "Low-High"),
                 variable = label)
}
lisa_df <- dplyr::bind_rows(
  lisa_one(x_lny21, "ln PIB/hab., 2021"),
  lisa_one(x_gmean, "Croissance moyenne g, 2001-2021")
)
readr::write_excel_csv(lisa_df, file.path(dir_tab, "07_lisa_clusters.csv"))
print(as.data.frame(lisa_df |> dplyr::count(variable, cluster) |>
                      tidyr::pivot_wider(names_from = cluster, values_from = n, values_fill = 0)))

lisa_sf <- dplyr::left_join(nuts2, lisa_df, by = c("NUTS_ID" = "geo"))
lisa_sf$variable <- factor(lisa_sf$variable, levels = c("ln PIB/hab., 2021", "Croissance moyenne g, 2001-2021"))
lisa_sf$cluster <- factor(lisa_sf$cluster, levels = c("High-High", "Low-Low", "High-Low", "Low-High", "Non significatif"))
cols_lisa <- c("High-High" = "#d1495b", "Low-Low" = "#1b6ca8", "High-Low" = "#e9a03b",
               "Low-High" = "#4f9d69", "Non significatif" = "grey88")
p_lisa <- ggplot(lisa_sf) +
  geom_sf(aes(fill = cluster), colour = "white", linewidth = 0.03) +
  facet_wrap(~ variable, nrow = 1) +
  scale_fill_manual(values = cols_lisa, drop = FALSE, name = "Cluster LISA") +
  labs(title = "Cartes LISA (clusters spatiaux locaux, seuil de significativite 5 %)",
       caption = paste0(CREDIT, "\n",
                        "Source : Eurostat, calculs de l'auteur. Tests I_i locaux (spdep::localmoran), p-values non ajustees ; W k=5.")) +
  theme_void(base_size = 10) +
  theme(plot.caption = element_text(hjust = 0, size = 7.5), plot.title = element_text(face = "bold"),
        legend.position = "bottom")
save_plot(p_lisa, "fig06_lisa_carte", 11, 5.8)

# =============================================================================
# 13. FIN
# =============================================================================
writeLines(capture.output(sessionInfo()), file.path(ROOT, "outputs", "sessionInfo_01.txt"))
message("\n== Etape 1 terminee ==")
message("  Panel   : ", file.path(dir_proc, "panel.rds"), " (", nrow(panel), " obs.)")
message("  Poids W : ", file.path(dir_proc, "weights.rds"))
message("  Tableaux: ", dir_tab)
message("  Figures : ", dir_fig)
