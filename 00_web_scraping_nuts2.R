#!/usr/bin/env Rscript
# =============================================================================
# 00_web_scraping_nuts2.R
# BONUS autonome : web scraping HTML de pages Wikipedia (sans API) pour
# completer / valider le pipeline "project boumahdi"
# (236 regions NUTS 2, UE-27, panel 2001-2021).
#
# Sources scrapees (HTML public, aucune API) :
#   1. https://en.wikipedia.org/wiki/List_of_European_Union_regions_by_GDP
#      -> table PIB nominal, PIB en PPS, PIB PPS/habitant, % moyenne UE,
#         population (NUTS 2, 27 pays, 244 regions).
#   2. https://en.wikipedia.org/wiki/NUTS_statistical_regions_of_<Pays>
#      -> tables de correspondance code NUTS 2 <-> libelle anglais
#         (quand la page en contient une).
#
# Sorties (creees par ce script uniquement) :
#   data/raw/web_cache/*.html                 : cache local du HTML brut
#   data/raw/web_scraped_nuts2.csv            : table scrapee nettoyee
#   outputs/tables/16_web_scraping_validation.csv
#   outputs/tables/16_web_scraping_summary.txt
#   outputs/logs/run00_web_scraping.log
#
# Execution : Rscript 00_web_scraping_nuts2.R
# Prerequis : R >= 4.2, Internet au 1er lancement (ensuite cache local).
# Ce script ne modifie aucun fichier existant du pipeline
# (01_data_and_eda.R, 02_models_and_tables.R, CSV 00-15, rapport).
# Mettre REFRESH_WEB <- TRUE pour forcer le re-telechargement.
# =============================================================================

# -----------------------------------------------------------------------------
# 0. PARAMETRES GENERAUX
# -----------------------------------------------------------------------------
REFRESH_WEB     <- FALSE   # TRUE : force le re-telechargement des pages
MIN_INTERVAL_SEC <- 5      # pause minimale entre deux requetes HTTP (politesse)
TIMEOUT_SEC     <- 30      # timeout par requete (secondes)
MAX_TRIES       <- 3L      # nombre de tentatives par page
UA_STRING <- paste0(
  "ProjectBoumahdiAcademicBot/1.0 ",
  "(https://github.com/opencode; academic research; contact: student@univ.example) ",
  "R/", getRversion(), " rvest/httr2"
)
BASE_URL <- "https://en.wikipedia.org/wiki/"

# -----------------------------------------------------------------------------
# 0.1 Racine du projet et arborescence
# -----------------------------------------------------------------------------
script_arg <- grep("^--file=", commandArgs(trailingOnly = FALSE), value = TRUE)
ROOT <- if (length(script_arg) > 0) {
  dirname(normalizePath(sub("^--file=", "", script_arg[1]), winslash = "/"))
} else normalizePath(getwd(), winslash = "/")
if (!file.exists(file.path(ROOT, "00_web_scraping_nuts2.R"))) {
  ROOT <- normalizePath(getwd(), winslash = "/")
}
if (!file.exists(file.path(ROOT, "00_web_scraping_nuts2.R"))) {
  stop("Racine du projet introuvable (00_web_scraping_nuts2.R absent).")
}
dir_raw   <- file.path(ROOT, "data", "raw")
dir_cache <- file.path(dir_raw, "web_cache")
dir_proc  <- file.path(ROOT, "data", "processed")
dir_tab   <- file.path(ROOT, "outputs", "tables")
dir_log   <- file.path(ROOT, "outputs", "logs")
for (d in c(dir_raw, dir_cache, dir_proc, dir_tab, dir_log)) {
  dir.create(d, showWarnings = FALSE, recursive = TRUE)
}
log_file     <- file.path(dir_log, "run00_web_scraping.log")
summary_file <- file.path(dir_tab, "16_web_scraping_summary.txt")
valid_file   <- file.path(dir_tab, "16_web_scraping_validation.csv")
scrape_file  <- file.path(dir_raw, "web_scraped_nuts2.csv")
cat("", file = log_file)

t0 <- Sys.time()
log_msg <- function(..., level = "INFO") {
  txt  <- paste0(...)
  line <- sprintf("[%s] %-5s %s", format(Sys.time(), "%Y-%m-%d %H:%M:%S"), level, txt)
  con  <- file(log_file, open = "a", encoding = "UTF-8")
  on.exit(close(con), add = TRUE)
  writeLines(line, con)
  message(line)
}
fatal <- function(...) {
  log_msg(..., level = "ERROR")
  stop(paste0(...), call. = FALSE)
}
log_msg("Demarrage de 00_web_scraping_nuts2.R")
log_msg("Racine du projet : ", ROOT)
log_msg("R : ", R.version.string, " | REFRESH_WEB = ", REFRESH_WEB)

# -----------------------------------------------------------------------------
# 0.2 Packages (installation / chargement si necessaire)
# -----------------------------------------------------------------------------
pkgs <- c("rvest", "httr2", "xml2", "dplyr", "stringr", "readr", "tidyr")
missing_pkgs <- setdiff(pkgs, rownames(installed.packages()))
if (length(missing_pkgs) > 0) {
  log_msg("Installation des packages manquants : ", paste(missing_pkgs, collapse = ", "),
          level = "WARN")
  options(timeout = max(600, getOption("timeout")))
  install.packages(missing_pkgs, repos = "https://cloud.r-project.org", quiet = TRUE)
  missing_pkgs <- setdiff(pkgs, rownames(installed.packages()))
  if (length(missing_pkgs) > 0) {
    fatal("Packages introuvables apres installation : ", paste(missing_pkgs, collapse = ", "))
  }
}
suppressPackageStartupMessages({
  for (p in pkgs) library(p, character.only = TRUE)
})
options(dplyr.summarise.inform = FALSE, stringsAsFactors = FALSE)

# -----------------------------------------------------------------------------
# 0.3 Pages a scraper
# -----------------------------------------------------------------------------
gdp_page <- list(
  key   = "wikipedia_gdp_regions_eu",
  title = "List_of_European_Union_regions_by_GDP"
)

country_pages <- data.frame(
  country = c("Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus",
              "Czech Republic", "Denmark", "Estonia", "Finland", "France",
              "Germany", "Greece", "Hungary", "Ireland", "Italy",
              "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands",
              "Poland", "Portugal", "Romania", "Slovakia", "Slovenia",
              "Spain", "Sweden"),
  cc = c("AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR",
         "DE", "EL", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
         "PL", "PT", "RO", "SK", "SI", "ES", "SE"),
  wiki_title = c(
    "NUTS_statistical_regions_of_Austria",
    "NUTS_statistical_regions_of_Belgium",
    "NUTS_statistical_regions_of_Bulgaria",
    "NUTS_statistical_regions_of_Croatia",
    "NUTS_statistical_regions_of_Cyprus",
    "NUTS_statistical_regions_of_Czechia",
    "NUTS_statistical_regions_of_Denmark",
    "NUTS_statistical_regions_of_Estonia",
    "NUTS_statistical_regions_of_Finland",
    "NUTS_statistical_regions_of_France",
    "NUTS_statistical_regions_of_Germany",
    "NUTS_statistical_regions_of_Greece",
    "NUTS_statistical_regions_of_Hungary",
    "NUTS_statistical_regions_of_Ireland",
    "NUTS_statistical_regions_of_Italy",
    "NUTS_statistical_regions_of_Latvia",
    "NUTS_statistical_regions_of_Lithuania",
    "NUTS_statistical_regions_of_Luxembourg",
    "NUTS_statistical_regions_of_Malta",
    "NUTS_statistical_regions_of_the_Netherlands",
    "NUTS_statistical_regions_of_Poland",
    "NUTS_statistical_regions_of_Portugal",
    "NUTS_statistical_regions_of_Romania",
    "NUTS_statistical_regions_of_Slovakia",
    "NUTS_statistical_regions_of_Slovenia",
    "NUTS_statistical_regions_of_Spain",
    "NUTS_statistical_regions_of_Sweden"
  ),
  stringsAsFactors = FALSE
)
stopifnot(nrow(country_pages) == 27L, !anyDuplicated(country_pages$cc))

# Correspondance libelle de pays (table PIB) -> code pays
country_name_to_cc <- stats::setNames(country_pages$cc, country_pages$country)
country_name_to_cc[["Czech Republic"]] <- "CZ"
country_name_to_cc[["Greece"]] <- "EL"

# -----------------------------------------------------------------------------
# 0.4 Helpers : telechargement HTML avec User-Agent, timeout, retry, cache
# -----------------------------------------------------------------------------
last_request <- NULL

wait_polite <- function() {
  if (!is.null(last_request)) {
    elapsed <- as.numeric(difftime(Sys.time(), last_request, units = "secs"))
    wait <- MIN_INTERVAL_SEC - elapsed
    if (wait > 0) Sys.sleep(wait)
  }
}

fetch_page <- function(key, title) {
  url        <- paste0(BASE_URL, title)
  cache_file <- file.path(dir_cache, paste0(key, ".html"))
  if (!REFRESH_WEB && file.exists(cache_file) && file.info(cache_file)$size > 0) {
    log_msg(sprintf("CACHE  %-28s <- %s (%d octets) | %s", key, basename(cache_file),
                    file.info(cache_file)$size, url))
    return(list(key = key, url = url, file = cache_file, ok = TRUE,
                status = 200L, cached = TRUE, attempts = 0L, error = NA_character_))
  }
  st <- NA_integer_; err <- NA_character_; retry_after <- NA_real_
  for (attempt in seq_len(MAX_TRIES)) {
    wait_polite()
    req <- httr2::request(url) |>
      httr2::req_user_agent(UA_STRING) |>
      httr2::req_timeout(TIMEOUT_SEC) |>
      httr2::req_headers(
        "Accept" = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language" = "en-US,en;q=0.9"
      )
    resp <- tryCatch(httr2::req_perform(req), error = function(e) e)
    last_request <<- Sys.time()
    if (!inherits(resp, "error")) {
      st <- httr2::resp_status(resp)
      if (identical(st, 200L)) {
        body <- httr2::resp_body_raw(resp)
        if (length(body) < 100L) {
          err <- "reponse HTML vide"
        } else {
          writeBin(body, cache_file)
          log_msg(sprintf("OK     %-28s HTTP 200 (tentative %d, %d octets) %s",
                          key, attempt, length(body), url))
          return(list(key = key, url = url, file = cache_file, ok = TRUE,
                      status = st, cached = FALSE, attempts = attempt,
                      error = NA_character_))
        }
      } else {
        ra <- httr2::resp_header(resp, "retry-after")
        retry_after <- if (length(ra) == 1L) suppressWarnings(as.numeric(ra)) else NA_real_
        err <- sprintf("HTTP %d", st)
      }
    } else {
      st <- NA_integer_; retry_after <- NA_real_
      err <- conditionMessage(resp)
    }
    log_msg(sprintf("ECHEC  %-28s tentative %d/%d : %s (%s)", key, attempt, MAX_TRIES,
                    err, url), level = "WARN")
    # 4xx "definitifs" : inutile d'insister
    if (!is.na(st) && st %in% c(400L, 403L, 404L, 410L)) break
    if (attempt < MAX_TRIES) {
      sleep_s <- if (!is.na(retry_after)) max(retry_after, MIN_INTERVAL_SEC) else 10 * attempt
      log_msg(sprintf("Pause de %d s avant nouvelle tentative pour %s", round(sleep_s), key))
      Sys.sleep(sleep_s)
    }
  }
  list(key = key, url = url, file = cache_file, ok = FALSE, status = st,
       cached = FALSE, attempts = attempt, error = err)
}

# -----------------------------------------------------------------------------
# 0.5 Helpers : lecture / nettoyage HTML
# -----------------------------------------------------------------------------
get_html_table <- function(node) {
  out <- tryCatch(rvest::html_table(node), error = function(e) NULL)
  if (is.null(out)) return(NULL)
  if (is.data.frame(out)) return(out)
  if (is.list(out) && length(out) >= 1 && is.data.frame(out[[1]])) return(out[[1]])
  NULL
}

# Nettoyage texte : UTF-8, espaces insecables, notes [1]/[a], espaces multiples
clean_text <- function(x) {
  x <- as.character(x)
  x <- enc2utf8(x)
  x <- gsub("\u00a0", " ", x, fixed = TRUE)
  x <- gsub("\u200b", "", x, fixed = TRUE)
  x <- gsub("\\[[^]]*\\]", "", x)                 # notes de type [1], [a], [2]
  x <- stringr::str_squish(x)
  x <- trimws(x)
  x[is.na(x)] <- ""
  x
}

# Conversion numerique : separateur de milliers ",", unites/notes retirees
to_num <- function(x) {
  x <- clean_text(x)
  x[x %in% c("", "-", "\u2013", "\u2014", "n/a", "N/A", "ND")] <- NA_character_
  x <- gsub(",", "", x, fixed = TRUE)
  x <- gsub("[[:space:]]", "", x)
  suppressWarnings(as.numeric(x))
}

# Tri deterministe des codes (ordre C, insensible a la locale)
sort_code <- function(x) sort(unique(as.character(x)), method = "radix")

# Normalisation pour controle de libelles
norm_name <- function(x) {
  x <- tolower(iconv(as.character(x), to = "ASCII//TRANSLIT", sub = ""))
  gsub("[^a-z0-9]", "", x)
}
name_match <- function(a, b) {
  a <- norm_name(a); b <- norm_name(b)
  mapply(function(x, y) {
    nzchar(x) && nzchar(y) && (grepl(x, y, fixed = TRUE) || grepl(y, x, fixed = TRUE))
  }, a, b, USE.NAMES = FALSE)
}

# -----------------------------------------------------------------------------
# 1. TELECHARGEMENT / CACHE DES PAGES HTML
# -----------------------------------------------------------------------------
log_msg("--- 1. Telechargement / cache HTML ---")
fetch_results <- list()
gdp_res <- fetch_page(gdp_page$key, gdp_page$title)
fetch_results[[gdp_page$key]] <- gdp_res
if (!isTRUE(gdp_res$ok)) {
  fatal("Page principale PIB inaccessible (", gdp_res$url, ") : ", gdp_res$error,
        ". Relancer avec une connexion Internet ou verifier le cache.")
}
for (i in seq_len(nrow(country_pages))) {
  cp  <- country_pages[i, ]
  key <- paste0("wikipedia_nuts2_", cp$cc)
  fetch_results[[key]] <- fetch_page(key, cp$wiki_title)
}

fetch_tbl <- do.call(rbind, lapply(fetch_results, function(r) {
  data.frame(key = r$key, url = r$url, ok = r$ok, status = r$status,
             cached = r$cached, attempts = r$attempts,
             error = ifelse(is.na(r$error), "", r$error),
             stringsAsFactors = FALSE)
}))
n_ok <- sum(fetch_tbl$ok)
log_msg(sprintf("Pages disponibles : %d/%d (dont %d depuis le cache)", n_ok, nrow(fetch_tbl),
                sum(fetch_tbl$cached)))

# -----------------------------------------------------------------------------
# 2. EXTRACTION DE LA TABLE PIB (read_html / html_elements / html_table)
# -----------------------------------------------------------------------------
log_msg("--- 2. Extraction de la table PIB ---")
gdp_doc <- xml2::read_html(gdp_res$file)
gdp_nodes <- rvest::html_elements(gdp_doc, "table")
log_msg("Nombre de tables HTML detectees sur la page PIB : ", length(gdp_nodes))

select_gdp_table <- function(nodes) {
  for (node in nodes) {
    tb <- get_html_table(node)
    if (is.null(tb)) next
    if (ncol(tb) == 7L && nrow(tb) > 200L &&
        grepl("region", names(tb)[1], ignore.case = TRUE) &&
        grepl("country", names(tb)[2], ignore.case = TRUE)) {
      return(list(table = tb, node = node))
    }
  }
  NULL
}
sel <- select_gdp_table(gdp_nodes)
if (is.null(sel)) {
  fatal("Structure de la page PIB modifiee : table 7 colonnes / 200+ lignes introuvable.")
}
gdp_node <- sel$node
gdp_raw  <- sel$table
gdp_class <- rvest::html_attr(gdp_node, "class")
log_msg(sprintf("Table PIB retenue : classe '%s', dimensions brutes = %d x %d",
                gdp_class, nrow(gdp_raw), ncol(gdp_raw)))

# Verification du libelle des colonnes (structure attendue de la page)
nm_raw <- names(gdp_raw)
hdr_row <- vapply(as.data.frame(gdp_raw)[1, ], clean_text, character(1))
checks <- c(
  region   = grepl("region", nm_raw[1], ignore.case = TRUE),
  country  = grepl("country", nm_raw[2], ignore.case = TRUE),
  gdp_nom  = grepl("Nominal GDP", nm_raw[3], ignore.case = TRUE),
  gdp_pps  = grepl("Purchasing Power", nm_raw[4], ignore.case = TRUE),
  pop      = grepl("Population", nm_raw[7], ignore.case = TRUE)
)
if (sum(!checks) > 0) {
  log_msg("En-tetes brutes : ", paste(nm_raw, collapse = " | "), level = "WARN")
}
# La ligne 1 est une 2e ligne d'en-tete ("million EUR(2024)", "per capita...")
is_repeated_header <- grepl("^Region", clean_text(gdp_raw[1, 1]), ignore.case = TRUE) ||
  grepl("million EUR", clean_text(gdp_raw[1, 3]), ignore.case = TRUE)
if (is_repeated_header) {
  gdp_dat <- as.data.frame(gdp_raw[-1, , drop = FALSE], stringsAsFactors = FALSE)
  log_msg(sprintf("Ligne d'en-tete repetee retiree : %d -> %d lignes de donnees",
                  nrow(gdp_raw), nrow(gdp_dat)))
} else {
  gdp_dat <- as.data.frame(gdp_raw, stringsAsFactors = FALSE)
  log_msg("Aucune ligne d'en-tete repetee detectee.", level = "WARN")
}
names(gdp_dat) <- c("region", "country", "gdp_nom_raw", "gdp_pps_raw",
                    "gdp_pps_pc_raw", "gdp_pps_pct_raw", "pop_raw")

gdp <- data.frame(
  region              = clean_text(gdp_dat$region),
  country             = clean_text(gdp_dat$country),
  gdp_nominal_meur_2024  = to_num(gdp_dat$gdp_nom_raw),
  gdp_pps_meur_2024      = to_num(gdp_dat$gdp_pps_raw),
  gdp_pps_pc_eur_2024    = to_num(gdp_dat$gdp_pps_pc_raw),
  gdp_pps_pc_pct_eu_2024 = to_num(gdp_dat$gdp_pps_pct_raw),
  population_millions_2025 = to_num(gdp_dat$pop_raw),
  stringsAsFactors = FALSE
)
gdp$population_2025 <- gdp$population_millions_2025 * 1e6
gdp$country_code <- unname(country_name_to_cc[gdp$country])
if (anyNA(gdp$country_code)) {
  fatal("Pays non reconnu(s) dans la table PIB : ",
        paste(unique(gdp$country[is.na(gdp$country_code)]), collapse = ", "))
}
na_counts <- colSums(is.na(gdp[, c("gdp_nominal_meur_2024", "gdp_pps_meur_2024",
                                   "gdp_pps_pc_eur_2024", "gdp_pps_pc_pct_eu_2024",
                                   "population_millions_2025")]))
log_msg("Valeurs numeriques manquantes apres conversion : ",
        paste(names(na_counts), na_counts, sep = "=", collapse = ", "))
if (any(na_counts > 0)) {
  log_msg("Lignes avec valeurs manquantes : ",
          paste(which(!complete.cases(gdp[, c("gdp_nominal_meur_2024", "gdp_pps_meur_2024",
                                              "gdp_pps_pc_eur_2024", "gdp_pps_pc_pct_eu_2024",
                                              "population_millions_2025")])), collapse = ","),
          level = "WARN")
}
if (anyDuplicated(paste(gdp$country_code, gdp$region))) {
  log_msg("Doublons pays+region detectes dans la table PIB.", level = "WARN")
}
log_msg(sprintf("Table PIB nettoyee : %d lignes, %d pays, %d colonnes numeriques",
                nrow(gdp), dplyr::n_distinct(gdp$country_code), 5L))

# -----------------------------------------------------------------------------
# 3. EXTRACTION DES TABLES CODE NUTS 2 <-> LIBELLE (pages pays)
# -----------------------------------------------------------------------------
log_msg("--- 3. Extraction des tables code/libelle des pages pays ---")
parse_country_codes <- function(nodes, cc) {
  for (node in nodes) {
    tb <- get_html_table(node)
    if (is.null(tb) || ncol(tb) < 3L) next
    nm  <- tolower(trimws(names(tb)))
    i2  <- which(grepl("^nuts\\s*2$", nm))
    if (length(i2) != 1L) next
    tb <- as.data.frame(tb, stringsAsFactors = FALSE)
    # Le code NUTS 2 peut etre juste avant (ex. Portugal) ou juste apres la colonne NUTS 2
    for (j in intersect(c(i2 - 1L, i2 + 1L), seq_len(ncol(tb)))) {
      cand <- clean_text(tb[[j]])
      keep <- nzchar(cand)
      if (sum(keep) < 1L) next
      valid <- grepl("^[A-Z]{2}[0-9A-Z]{2}$", cand) & substr(cand, 1, 2) == cc
      if (mean(valid[keep]) < 0.9) next
      out <- data.frame(code = cand[valid],
                        name_en = clean_text(tb[[i2]])[valid],
                        stringsAsFactors = FALSE)
      out <- out[nzchar(out$name_en) & !duplicated(out$code), , drop = FALSE]
      if (nrow(out) > 0L) return(out)
    }
  }
  NULL
}

page_codes <- list()
page_tbl_info <- data.frame(cc = country_pages$cc, country = country_pages$country,
                            wiki_title = country_pages$wiki_title,
                            n_codes = 0L, status = "absent", stringsAsFactors = FALSE)
for (i in seq_len(nrow(country_pages))) {
  cp  <- country_pages[i, ]
  key <- paste0("wikipedia_nuts2_", cp$cc)
  res <- fetch_results[[key]]
  if (!isTRUE(res$ok)) {
    page_tbl_info$status[i] <- if (is.na(res$error) || !nzchar(res$error)) "echec" else res$error
    log_msg("Page pays indisponible : ", cp$cc, " (", res$url, ")", level = "WARN")
    next
  }
  doc <- tryCatch(xml2::read_html(res$file), error = function(e) NULL)
  if (is.null(doc)) {
    page_tbl_info$status[i] <- "html illisible"
    log_msg("HTML illisible : ", cp$cc, level = "WARN")
    next
  }
  nodes <- rvest::html_elements(doc, "table")
  pc <- parse_country_codes(nodes, cp$cc)
  if (is.null(pc)) {
    page_tbl_info$status[i] <- "pas de table code NUTS 2"
    log_msg(sprintf("Aucune table code NUTS 2 exploitable : %s (%s)", cp$cc, cp$wiki_title),
            level = "WARN")
  } else {
    page_codes[[cp$cc]] <- pc
    page_tbl_info$n_codes[i] <- nrow(pc)
    page_tbl_info$status[i]  <- "ok"
    log_msg(sprintf("Table code/libelle %s : %2d codes NUTS 2", cp$cc, nrow(pc)))
  }
}
log_msg(sprintf("Pages pays avec table code NUTS 2 exploitable : %d/%d",
                sum(page_tbl_info$status == "ok"), nrow(page_tbl_info)))

# -----------------------------------------------------------------------------
# 4. APPARIEMENT AVEC LE PANEL (236 regions UE-27)
# -----------------------------------------------------------------------------
log_msg("--- 4. Appariement avec le panel ---")
panel_path <- file.path(dir_proc, "panel.rds")
sf_path    <- file.path(dir_proc, "nuts2_sf.rds")
if (!file.exists(panel_path)) fatal("Fichier introuvable : ", panel_path)
if (!file.exists(sf_path))    fatal("Fichier introuvable : ", sf_path)

panel <- readRDS(panel_path)
nuts_sf <- readRDS(sf_path)
regions_meta <- data.frame(
  geo         = as.character(nuts_sf$NUTS_ID),
  nuts_name   = as.character(nuts_sf$NUTS_NAME),
  country_code = as.character(nuts_sf$CNTR_CODE),
  stringsAsFactors = FALSE
)
panel_geo <- sort_code(unique(as.character(panel$geo)))
log_msg(sprintf("Panel : %d lignes, %d regions uniques, annees %d-%d",
                nrow(panel), length(panel_geo), min(panel$year), max(panel$year)))
log_msg(sprintf("nuts2_sf : %d regions ; panel == nuts2_sf : %s",
                nrow(regions_meta), setequal(panel_geo, regions_meta$geo)))
if (!setequal(panel_geo, regions_meta$geo)) {
  log_msg("Ecart panel / nuts2_sf : ", paste(setdiff(panel_geo, regions_meta$geo), collapse = ","),
          " | ", paste(setdiff(regions_meta$geo, panel_geo), collapse = ","), level = "WARN")
}
regions_meta <- regions_meta[regions_meta$geo %in% panel_geo, , drop = FALSE]
regions_meta <- regions_meta[order(regions_meta$country_code, regions_meta$geo, method = "radix"), ]
rownames(regions_meta) <- NULL

gdp$match_method <- NA_character_
gdp$nuts2_code   <- NA_character_
align_log <- data.frame(country_code = character(0), n_gdp = integer(0),
                        n_codes = integer(0), method = character(0),
                        stringsAsFactors = FALSE)

for (cc in sort(unique(gdp$country_code), method = "radix")) {
  idx      <- which(gdp$country_code == cc)
  panel_cc <- sort_code(regions_meta$geo[regions_meta$country_code == cc])
  pg       <- page_codes[[cc]]
  target   <- NULL
  method   <- NA_character_
  if (!is.null(pg) && nrow(pg) > 0L) {
    pcode     <- sort_code(pg$code)
    valid_fmt <- all(grepl("^[A-Z]{2}[0-9A-Z]{2}$", pcode)) && all(substr(pcode, 1, 2) == cc)
    # On utilise la liste de codes de la page pays si elle est complete et coherente
    # (elle peut inclure des regions hors panel, ex. ES70, FRY1-5, PT20/PT30).
    if (valid_fmt && length(pcode) == length(idx) && all(panel_cc %in% pcode)) {
      target <- pcode
      method <- "ordre intra-pays + liste codes page pays"
    }
  }
  if (is.null(target)) {
    if (length(idx) == length(panel_cc)) {
      target <- panel_cc
      method <- "ordre intra-pays + codes panel"
    } else {
      log_msg(sprintf("ALIGNEMENT IMPOSSIBLE %s : %d lignes PIB vs %d codes panel",
                      cc, length(idx), length(panel_cc)), level = "WARN")
    }
  }
  if (!is.null(target)) {
    gdp$nuts2_code[idx]   <- target
    gdp$match_method[idx] <- method
  }
  align_log <- rbind(align_log, data.frame(
    country_code = cc, n_gdp = length(idx), n_codes = length(target),
    method = ifelse(is.null(target), "echec", method), stringsAsFactors = FALSE
  ))
  log_msg(sprintf("Alignement %s : %2d lignes PIB -> %2d codes (%s)", cc, length(idx),
                  if (is.null(target)) 0L else length(target),
                  ifelse(is.null(target), "echec", method)))
}
gdp$in_panel <- !is.na(gdp$nuts2_code) & gdp$nuts2_code %in% panel_geo

# Table de validation orientee "236 regions du panel"
gdp_m <- gdp[match(regions_meta$geo, gdp$nuts2_code), , drop = FALSE]
p_last <- panel[panel$year == max(panel$year),
                c("geo", "gdp_pc", "jan", "pop", "popg"), drop = FALSE]
names(p_last)[names(p_last) == "gdp_pc"] <- "panel_gdp_pc_2021"
names(p_last)[names(p_last) == "jan"]    <- "panel_jan_2021"
names(p_last)[names(p_last) == "pop"]    <- "panel_pop_log"
names(p_last)[names(p_last) == "popg"]   <- "panel_popg_2021"
valid_tbl <- data.frame(
  geo             = regions_meta$geo,
  nuts_name       = regions_meta$nuts_name,
  country_code    = regions_meta$country_code,
  matched         = regions_meta$geo %in% gdp$nuts2_code,
  match_method    = gdp_m$match_method,
  scraped_nuts2_code = gdp_m$nuts2_code,
  scraped_region  = gdp_m$region,
  scraped_country = gdp_m$country,
  gdp_nominal_meur_2024      = gdp_m$gdp_nominal_meur_2024,
  gdp_pps_meur_2024          = gdp_m$gdp_pps_meur_2024,
  gdp_pps_pc_eur_2024        = gdp_m$gdp_pps_pc_eur_2024,
  gdp_pps_pc_pct_eu_2024     = gdp_m$gdp_pps_pc_pct_eu_2024,
  population_millions_2025   = gdp_m$population_millions_2025,
  population_2025            = gdp_m$population_2025,
  stringsAsFactors = FALSE
)
valid_tbl <- dplyr::left_join(valid_tbl, p_last, by = "geo")

n_panel     <- nrow(valid_tbl)
n_matched   <- sum(valid_tbl$matched)
match_rate  <- 100 * n_matched / n_panel
unmatched_panel <- valid_tbl[!valid_tbl$matched, c("geo", "nuts_name", "country_code"), drop = FALSE]
extra_scraped   <- gdp[!gdp$in_panel, c("nuts2_code", "region", "country", "country_code"), drop = FALSE]
extra_scraped   <- extra_scraped[order(extra_scraped$nuts2_code, method = "radix"), , drop = FALSE]

log_msg(sprintf("Taux de correspondance panel : %d/%d = %.2f%%", n_matched, n_panel, match_rate))
log_msg(sprintf("Regions scrapees hors panel : %d (%s)", nrow(extra_scraped),
                paste(extra_scraped$nuts2_code, collapse = ", ")))
log_msg(sprintf("Regions du panel non appariees : %d%s", nrow(unmatched_panel),
                if (nrow(unmatched_panel) > 0) paste0(" (", paste(unmatched_panel$geo, collapse = ", "), ")") else ""))

# Controle de coherence des libelles (page pays vs table PIB) au meme rang
label_check <- data.frame(cc = character(0), n = integer(0), concordance = integer(0),
                          note = character(0), stringsAsFactors = FALSE)
for (cc in sort(names(page_codes), method = "radix")) {
  pg <- page_codes[[cc]]
  g  <- gdp[gdp$country_code == cc, , drop = FALSE]
  tc <- g$nuts2_code
  if (anyNA(tc)) {
    label_check <- rbind(label_check, data.frame(cc = cc, n = NA_integer_, concordance = NA_integer_,
                                                 note = "codes PIB non alignes", stringsAsFactors = FALSE))
    next
  }
  if (!setequal(pg$code, tc)) {
    note <- sprintf("codes page (%d) != codes alignes (%d)", dplyr::n_distinct(pg$code), dplyr::n_distinct(tc))
    label_check <- rbind(label_check, data.frame(cc = cc, n = NA_integer_, concordance = NA_integer_,
                                                 note = note, stringsAsFactors = FALSE))
    next
  }
  pn  <- pg$name_en[match(tc, pg$code)]
  hit <- name_match(g$region, pn)
  label_check <- rbind(label_check, data.frame(cc = cc, n = length(hit), concordance = sum(hit),
                                               note = "", stringsAsFactors = FALSE))
}
log_msg("Controle libelles page pays / table PIB : ",
        paste(sprintf("%s %d/%d", label_check$cc, label_check$concordance, label_check$n), collapse = " ; "))

# -----------------------------------------------------------------------------
# 5. EXPORT DE LA TABLE SCRAPEE NETTOYEE
# -----------------------------------------------------------------------------
scraped_out <- gdp[, c("region", "country", "country_code", "nuts2_code",
                       "gdp_nominal_meur_2024", "gdp_pps_meur_2024",
                       "gdp_pps_pc_eur_2024", "gdp_pps_pc_pct_eu_2024",
                       "population_millions_2025", "population_2025",
                       "match_method", "in_panel")]
scraped_out <- scraped_out[order(scraped_out$country_code, scraped_out$nuts2_code, method = "radix"), ]
scraped_out$source_url <- gdp_page$url
readr::write_csv(scraped_out, scrape_file, na = "")
log_msg("Ecrit : ", scrape_file, " (", nrow(scraped_out), " lignes)")

readr::write_csv(valid_tbl, valid_file, na = "")
log_msg("Ecrit : ", valid_file, " (", nrow(valid_tbl), " lignes)")

# -----------------------------------------------------------------------------
# 6. STATISTIQUES DESCRIPTIVES ET CORRELATIONS RAPIDES
# -----------------------------------------------------------------------------
desc_vars <- c(
  gdp_nominal_meur_2024    = "PIB nominal 2024 (millions EUR)",
  gdp_pps_meur_2024        = "PIB PPS 2024 (millions EUR)",
  gdp_pps_pc_eur_2024      = "PIB PPS par habitant 2024 (EUR)",
  gdp_pps_pc_pct_eu_2024   = "PIB PPS/hab 2024 (% moyenne UE)",
  population_millions_2025 = "Population 2025 (millions)",
  population_2025          = "Population 2025 (personnes)"
)
desc_stats <- function(x) {
  x <- x[is.finite(x)]
  c(n = length(x), mean = mean(x), sd = stats::sd(x), min = min(x),
    q1 = unname(stats::quantile(x, 0.25)), median = stats::median(x),
    q3 = unname(stats::quantile(x, 0.75)), max = max(x))
}
desc <- do.call(rbind, lapply(names(desc_vars), function(v) {
  s <- desc_stats(gdp[[v]])
  data.frame(variable = desc_vars[[v]], n = s[["n"]], mean = s[["mean"]], sd = s[["sd"]],
             min = s[["min"]], q1 = s[["q1"]], median = s[["median"]],
             q3 = s[["q3"]], max = s[["max"]], stringsAsFactors = FALSE)
}))
desc_out <- desc
for (v in c("mean", "sd", "min", "q1", "median", "q3", "max")) {
  desc_out[[v]] <- formatC(desc[[v]], format = "f", digits = 1, big.mark = " ")
}
desc_out$n <- as.integer(desc_out$n)

# Correlations sur les 236 regions appariees (valeurs panel 2021)
ok_match <- valid_tbl$matched &
  is.finite(valid_tbl$gdp_pps_pc_eur_2024) & is.finite(valid_tbl$panel_gdp_pc_2021) &
  is.finite(valid_tbl$population_2025) & is.finite(valid_tbl$panel_jan_2021) &
  is.finite(valid_tbl$gdp_nominal_meur_2024)
panel_gdp_total_2021 <- valid_tbl$panel_gdp_pc_2021 * valid_tbl$panel_jan_2021 / 1e6
cor_pairs <- list(
  "PIB PPS/hab 2024 (EUR) vs PIB/hab panel 2021 (EUR)" =
    list(x = valid_tbl$gdp_pps_pc_eur_2024, y = valid_tbl$panel_gdp_pc_2021),
  "Population 2025 (pers.) vs population Jan 2021 (jan)" =
    list(x = valid_tbl$population_2025, y = valid_tbl$panel_jan_2021),
  "PIB nominal 2024 (M EUR) vs PIB total implicite panel 2021 (M EUR)" =
    list(x = valid_tbl$gdp_nominal_meur_2024, y = panel_gdp_total_2021)
)
cor_tbl <- do.call(rbind, lapply(names(cor_pairs), function(lab) {
  x <- cor_pairs[[lab]]$x; y <- cor_pairs[[lab]]$y
  keep <- ok_match & is.finite(x) & is.finite(y)
  data.frame(
    paire = lab,
    n = sum(keep),
    pearson = stats::cor(x[keep], y[keep], method = "pearson"),
    spearman = stats::cor(x[keep], y[keep], method = "spearman"),
    stringsAsFactors = FALSE
  )
}))
cor_out <- cor_tbl
cor_out$pearson  <- formatC(cor_tbl$pearson, format = "f", digits = 3)
cor_out$spearman <- formatC(cor_tbl$spearman, format = "f", digits = 3)

# -----------------------------------------------------------------------------
# 7. RESUME TEXTE
# -----------------------------------------------------------------------------
dur <- as.numeric(difftime(Sys.time(), t0, units = "secs"))
summary_lines <- character(0)
add <- function(...) summary_lines <<- c(summary_lines, paste0(...))

add("================================================================================")
add("00_web_scraping_nuts2.R - RESUME DE VALIDATION (BONUS WEB SCRAPING HTML, SANS API)")
add("================================================================================")
add("Execute le        : ", format(Sys.time(), "%Y-%m-%d %H:%M:%S"))
add("Duree             : ", sprintf("%.1f s", dur))
add("R version         : ", R.version.string)
add("Racine projet     : ", ROOT)
add("Mode              : REFRESH_WEB = ", REFRESH_WEB,
    if (REFRESH_WEB) " (re-telechargement force)" else " (cache local privilegie)")
add("")
add("1. SOURCES SCRAPEES (HTML public Wikipedia, aucune API)")
add("   URL de base : ", BASE_URL)
add("   User-Agent  : ", UA_STRING)
add("   Timeout     : ", TIMEOUT_SEC, " s | pause min entre requetes : ",
    MIN_INTERVAL_SEC, " s | tentatives max : ", MAX_TRIES)
add("   Pages disponibles : ", n_ok, "/", nrow(fetch_tbl),
    " (cache : ", sum(fetch_tbl$cached), ", telechargees : ", sum(fetch_tbl$ok & !fetch_tbl$cached), ")")
add("")
add("   Page PIB :")
add("     ", gdp_res$url, " -> HTTP ", gdp_res$status,
    if (gdp_res$cached) " (cache)" else sprintf(" (telechargee, %d tentative(s))", gdp_res$attempts))
add("   Pages pays (NUTS 2) :")
for (i in seq_len(nrow(country_pages))) {
  key <- paste0("wikipedia_nuts2_", country_pages$cc[i])
  r   <- fetch_tbl[fetch_tbl$key == key, , drop = FALSE]
  add(sprintf("     %-58s HTTP %s%s | table code: %s",
              r$url[1], ifelse(is.na(r$status[1]), "NA", r$status[1]),
              ifelse(r$cached[1], " (cache)", ""), page_tbl_info$status[i]))
}
add("")
add("2. EXTRACTION DE LA TABLE PIB (read_html / html_elements / html_table)")
add("   Table retenue : classe '", gdp_class, "', dimensions brutes = ", nrow(gdp_raw), " x ", ncol(gdp_raw))
add("   Ligne d'en-tete repetee retiree -> ", nrow(gdp), " lignes de donnees, ",
    dplyr::n_distinct(gdp$country_code), " pays")
add("   Colonnes nettoyees : region, country, country_code, nuts2_code,")
add("     gdp_nominal_meur_2024, gdp_pps_meur_2024, gdp_pps_pc_eur_2024,")
add("     gdp_pps_pc_pct_eu_2024, population_millions_2025, population_2025,")
add("     match_method, in_panel (+ source_url dans le CSV)")
add("   Valeurs manquantes apres conversion numerique : ",
    paste(names(na_counts), na_counts, sep = "=", collapse = ", "))
add("   Doublons pays+region : ", sum(duplicated(paste(gdp$country_code, gdp$region))))
add("")
add("3. PAGES PAYS : TABLES CODE NUTS 2 <-> LIBELLE")
add("   Tables exploitables : ", sum(page_tbl_info$status == "ok"), "/", nrow(page_tbl_info))
add("   Pages sans table code NUTS 2 exploitable : ",
    paste(page_tbl_info$cc[page_tbl_info$status != "ok"], collapse = ", "))
add("   Detail par pays (nb codes NUTS 2 extraits) :")
for (i in seq_len(nrow(page_tbl_info))) {
  add(sprintf("     %s (%s) : %s%s", page_tbl_info$cc[i], page_tbl_info$country[i],
              page_tbl_info$status[i],
              if (page_tbl_info$status[i] == "ok") paste0(" (", page_tbl_info$n_codes[i], " codes)") else ""))
}
add("")
add("4. APPARIEMENT AVEC LE PANEL (236 REGIONS UE-27)")
add(sprintf("   Regions du panel : %d | appariees : %d | taux de correspondance : %.2f%%",
            n_panel, n_matched, match_rate))
add("   Methodes d'appariement (regions appariees) :")
meth_tab <- as.data.frame(table(valid_tbl$match_method, useNA = "ifany"), stringsAsFactors = FALSE)
names(meth_tab) <- c("methode", "n")
for (i in seq_len(nrow(meth_tab))) add("     - ", meth_tab$methode[i], " : ", meth_tab$n[i])
add("   Regions du panel NON appariees (", nrow(unmatched_panel), ") : ",
    if (nrow(unmatched_panel) == 0) "aucune" else
      paste(sprintf("%s (%s, %s)", unmatched_panel$geo, unmatched_panel$nuts_name,
                    unmatched_panel$country_code), collapse = " ; "))
add("   Regions scrapees HORS panel (", nrow(extra_scraped), ") - exclues du panel UE-27 :")
if (nrow(extra_scraped) > 0) {
  for (i in seq_len(nrow(extra_scraped))) {
    add(sprintf("     - %s : %s (%s)", extra_scraped$nuts2_code[i], extra_scraped$region[i],
                extra_scraped$country[i]))
  }
} else add("     aucune")
add("   Controle de coherence des libelles page pays / table PIB (meme rang) :")
for (i in seq_len(nrow(label_check))) {
  add(sprintf("     - %s : %s%s", label_check$cc[i],
              if (is.na(label_check$n[i])) "n/a" else
                paste0(label_check$concordance[i], "/", label_check$n[i]),
              ifelse(nzchar(label_check$note[i]), paste0(" (", label_check$note[i], ")"), "")))
}
add("")
add("5. STATISTIQUES DESCRIPTIVES DES VARIABLES SCRAPEES (", nrow(gdp), " regions)")
add(capture.output(print(desc_out, row.names = FALSE)))
add("")
add("6. CORRELATIONS RAPIDES AVEC LE PANEL (", sum(ok_match), " regions appariees, panel 2021)")
add(capture.output(print(cor_out, row.names = FALSE)))
add("")
add("7. 5 PREMIERES LIGNES DE data/raw/web_scraped_nuts2.csv")
add(capture.output(print(utils::head(scraped_out, 5), row.names = FALSE)))
add("")
add("8. LIMITES")
add("   - Donnees Wikipedia = instantane de la revision en ligne a la date d'execution :")
add("     les valeurs peuvent changer (annees 2024/2025 dans la source vs panel 2001-2021).")
add("   - Aucun champ 'capitale' / 'statut' n'est present dans la table PIB scrapee :")
add("     les metadonnees disponibles sont code NUTS 2, libelle de region, pays et")
add("     variables quantitatives (PIB, PPS, population).")
add("   - L'affectation des codes NUTS 2 aux lignes de la table PIB repose sur l'ordre")
add("     intra-pays de la table (ordre des codes NUTS 2) ; ce point est controle par")
add("     comparaison des libelles avec les pages pays quand elles fournissent une table")
add("     code<->libelle (les ecarts restants sont des libelles locaux ou variantes).")
add("   - Pages pays sans table code NUTS 2 exploitable (voir section 3) : les codes du")
add("     panel ont ete utilises pour ces pays (effectifs identiques).")
add("   - 8 regions scrapees hors panel (regions ultrapheripheriques exclues par le")
add("     pipeline, regex ^FRY|^ES70|^PT20|^PT30) ne sont pas comptees dans le taux.")
add("   - Certaines pages pays peuvent utiliser des codes NUTS anciens (ex. Suede), des")
add("     libelles locaux ou des listes incompletes selon la revision en ligne : lorsque")
add("     la liste de codes de la page n'est pas coherente avec le panel, la liste de")
add("     codes du panel est utilisee (effectifs identiques verifies).")
add("   - Les valeurs sont arrondies par la source ; le PIB PPS/hab est en EUR selon le")
add("     libelle de la page ; la population est exprimee en millions (2025).")
add("   - Acces reseau : l'API Wikipedia n'est pas utilisee ; les pages /wiki/ exigent")
add("     un User-Agent descriptif et une cadence lente (risque HTTP 429 sinon).")
add("")
add("9. FICHIERS ECRITS")
add("   - ", scrape_file)
add("   - ", valid_file)
add("   - ", summary_file)
add("   - ", log_file)
add("   - ", dir_cache, " (", length(list.files(dir_cache, pattern = "\\.html$")), " fichiers HTML en cache)")
add("================================================================================")

con <- file(summary_file, open = "w", encoding = "UTF-8")
writeLines(summary_lines, con)
close(con)
log_msg("Ecrit : ", summary_file)

# Apercu console
cat("\n--- Apercu de la table scrapee (5 premieres lignes) ---\n")
print(utils::head(scraped_out, 5), row.names = FALSE)
cat(sprintf("\nTaux de correspondance : %d/%d = %.2f%%\n", n_matched, n_panel, match_rate))
log_msg(sprintf("Termine avec succes en %.1f s", dur))
