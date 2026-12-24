#!/usr/bin/env Rscript
# =============================================================================
# 00_export_web_scraping_excel.R
# Construit UN SEUL classeur Excel clair et colore :
#   outputs/tables/16_web_scraping_nuts2.xlsx
# a partir des sorties de 00_web_scraping_nuts2.R (lecture seule).
#
# Feuilles du classeur :
#   1. Lisez-moi              : guide, chiffres clés, légende des couleurs
#   2. Synthèse               : indicateurs clés, corrélations, régions hors panel
#   3. Données scrapées       : 244 régions NUTS 2 (table PIB nettoyee, filtrable)
#   4. Validation panel       : 236 régions du panel + variables panel 2021 (filtrable)
#   5. Par pays               : comptage et taux de correspondance par pays
#   6. Stats descriptives     : moyennes, écarts-types, quartiles...
#   7. Sources                : 28 URL Wikipédia, statut HTTP, cache, table code
#   8. Méthodologie & limites : demarche, limites, reproduction
#
# Ce script ne modifie aucune donnee : il lit les CSV/TXT/log produits par
# 00_web_scraping_nuts2.R et ecrit uniquement le classeur .xlsx.
# Execution : Rscript 00_export_web_scraping_excel.R
# =============================================================================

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

for (pkg in c("openxlsx", "readr")) {
  if (!requireNamespace(pkg, quietly = TRUE)) {
    install.packages(pkg, repos = "https://cloud.r-project.org", quiet = TRUE)
  }
  if (!requireNamespace(pkg, quietly = TRUE)) stop("Package manquant : ", pkg)
}
suppressPackageStartupMessages({
  library(openxlsx)
  library(readr)
})

p_scraped <- file.path(ROOT, "data", "raw", "web_scraped_nuts2.csv")
p_valid   <- file.path(ROOT, "outputs", "tables", "16_web_scraping_validation.csv")
p_summary <- file.path(ROOT, "outputs", "tables", "16_web_scraping_summary.txt")
p_log     <- file.path(ROOT, "outputs", "logs", "run00_web_scraping.log")
p_out     <- file.path(ROOT, "outputs", "tables", "16_web_scraping_nuts2.xlsx")
for (p in c(p_scraped, p_valid, p_summary, p_log)) {
  if (!file.exists(p)) stop("Fichier introuvable : ", p)
}

scraped <- as.data.frame(readr::read_csv(p_scraped, show_col_types = FALSE),
                         stringsAsFactors = FALSE)
valid   <- as.data.frame(readr::read_csv(p_valid, show_col_types = FALSE),
                         stringsAsFactors = FALSE)
if (!is.logical(scraped$in_panel)) {
  scraped$in_panel <- toupper(as.character(scraped$in_panel)) %in% c("TRUE", "OUI", "1")
}
if (!is.logical(valid$matched)) {
  valid$matched <- toupper(as.character(valid$matched)) %in% c("TRUE", "OUI", "1")
}

# -----------------------------------------------------------------------------
# 1. Données derivees (recalculées a l'identique du script de scraping)
# -----------------------------------------------------------------------------
log_lines   <- readLines(p_log, encoding = "UTF-8", warn = FALSE)
summary_txt <- readLines(p_summary, encoding = "UTF-8", warn = FALSE)

# 28 pages depuis le journal : cle, fichier, taille, URL
cl <- grep("CACHE  ", log_lines, value = TRUE)
pat <- "CACHE[[:space:]]+([^[:space:]]+)[[:space:]]+<-[[:space:]]+([^[:space:]]+)[[:space:]]+\\(([0-9]+) octets\\)"
m <- regmatches(cl, regexec(pat, cl, perl = TRUE))
urls_cl <- vapply(strsplit(cl, "|", fixed = TRUE), function(p) trimws(p[2]), character(1))
fetch_df <- do.call(rbind, lapply(seq_along(m), function(i) {
  z <- m[[i]]
  data.frame(key = z[2], file = z[3], size = as.numeric(z[4]),
             url = urls_cl[i], stringsAsFactors = FALSE)
}))
if (is.null(fetch_df) || nrow(fetch_df) == 0L) stop("Aucune ligne CACHE dans le journal.")
if (anyNA(fetch_df$url) || any(!nzchar(fetch_df$url))) {
  stop("URL introuvable dans une ligne CACHE du journal.")
}
gdp_url <- fetch_df$url[fetch_df$key == "wikipedia_gdp_regions_eu"][1]

# Codes NUTS 2 extraits des pages pays (comptes lus dans le journal)
tl <- grep("Table code/libelle", log_lines, value = TRUE)
m2 <- regmatches(tl, regexec("Table code/libelle ([A-Z]{2}) :[[:space:]]+([0-9]+) codes",
                             tl, perl = TRUE))
code_counts <- stats::setNames(
  vapply(m2, function(z) as.integer(z[3]), integer(1)),
  vapply(m2, function(z) z[2], character(1))
)

# Statistiques descriptives (6 variables, 244 régions)
desc_vars <- c(
  gdp_nominal_meur_2024    = "PIB nominal 2024 (millions EUR)",
  gdp_pps_meur_2024        = "PIB PPS 2024 (millions EUR)",
  gdp_pps_pc_eur_2024      = "PIB PPS par habitant 2024 (EUR)",
  gdp_pps_pc_pct_eu_2024   = "PIB PPS/hab. 2024 (% moyenne UE)",
  population_millions_2025 = "Population 2025 (millions)",
  population_2025          = "Population 2025 (personnes)"
)
desc_stats <- function(x) {
  x <- x[is.finite(x)]
  c(n = length(x), mean = mean(x), sd = stats::sd(x), min = min(x),
    q1 = unname(stats::quantile(x, 0.25)), median = stats::median(x),
    q3 = unname(stats::quantile(x, 0.75)), max = max(x))
}
desc_df <- do.call(rbind, lapply(names(desc_vars), function(v) {
  s <- desc_stats(scraped[[v]])
  data.frame(Variable = desc_vars[[v]], n = as.integer(s[["n"]]),
             Moyenne = s[["mean"]], `Écart-type` = s[["sd"]], Min = s[["min"]],
             Q1 = s[["q1"]], `Median` = s[["median"]], Q3 = s[["q3"]], Max = s[["max"]],
             check.names = FALSE, stringsAsFactors = FALSE)
}))
names(desc_df) <- c("Variable", "n", "Moyenne", "Écart-type", "Min", "Q1", "Médiane", "Q3", "Max")

# Corrélations rapides avec le panel 2021 (n = 236)
ok_match <- valid$matched &
  is.finite(valid$gdp_pps_pc_eur_2024) & is.finite(valid$panel_gdp_pc_2021) &
  is.finite(valid$population_2025) & is.finite(valid$panel_jan_2021) &
  is.finite(valid$gdp_nominal_meur_2024)
pib_total_2021 <- valid$panel_gdp_pc_2021 * valid$panel_jan_2021 / 1e6
cor_pairs <- list(
  list(lab = "PIB PPS/hab. 2024 (EUR) vs PIB/hab. panel 2021 (EUR)",
       x = valid$gdp_pps_pc_eur_2024, y = valid$panel_gdp_pc_2021,
       com = "Corrélation positive forte (millésimes 2024 vs 2021)"),
  list(lab = "Population 2025 (habitants) vs population 1er janv. 2021 (panel)",
       x = valid$population_2025, y = valid$panel_jan_2021,
       com = "Corrélation positive quasi parfaite"),
  list(lab = "PIB nominal 2024 (MEUR) vs PIB total implicite panel 2021 (MEUR)",
       x = valid$gdp_nominal_meur_2024, y = pib_total_2021,
       com = "Corrélation positive quasi parfaite")
)
cor_df <- do.call(rbind, lapply(cor_pairs, function(cp) {
  keep <- ok_match & is.finite(cp$x) & is.finite(cp$y)
  data.frame(
    Paire = cp$lab, n = sum(keep),
    Pearson = stats::cor(cp$x[keep], cp$y[keep], method = "pearson"),
    Spearman = stats::cor(cp$x[keep], cp$y[keep], method = "spearman"),
    Lecture = cp$com, check.names = FALSE, stringsAsFactors = FALSE
  )
}))

# Régions scrapées hors panel (WO rows) et non appariées
extra <- scraped[!scraped$in_panel, c("region", "nuts2_code", "country", "country_code"), drop = FALSE]
extra <- extra[order(extra$nuts2_code, method = "radix"), , drop = FALSE]
rownames(extra) <- NULL
unmatched <- valid[!valid$matched, c("geo", "nuts_name", "country_code"), drop = FALSE]

# Synthèse par pays
ccs <- sort(unique(scraped$country_code), method = "radix")
by_country <- do.call(rbind, lapply(ccs, function(cc) {
  n_sc <- sum(scraped$country_code == cc)
  n_pa <- sum(valid$country_code == cc)
  n_ma <- sum(valid$country_code == cc & valid$matched)
  n_ex <- sum(scraped$country_code == cc & !scraped$in_panel)
  data.frame(
    Pays = scraped$country[scraped$country_code == cc][1], Code = cc,
    `Régions scrapées` = n_sc, `Régions du panel` = n_pa,
    `Régions appariées` = n_ma, `Hors panel` = n_ex,
    Taux = if (n_pa > 0) n_ma / n_pa else NA_real_,
    check.names = FALSE, stringsAsFactors = FALSE
  )
}))
total_row <- data.frame(
  Pays = "TOTAL UE-27", Code = "",
  `Régions scrapées` = nrow(scraped), `Régions du panel` = nrow(valid),
  `Régions appariées` = sum(valid$matched),
  `Hors panel` = sum(!scraped$in_panel),
  Taux = if (nrow(valid) > 0) sum(valid$matched) / nrow(valid) else NA_real_,
  check.names = FALSE, stringsAsFactors = FALSE
)
by_country <- rbind(by_country, total_row)

# Indicateurs clés
n_panel <- nrow(valid)
n_matched <- sum(valid$matched)
n_scraped <- nrow(scraped)
n_extra <- nrow(extra)
n_unmatched <- nrow(unmatched)
match_rate <- if (n_panel > 0) 100 * n_matched / n_panel else NA_real_
n_ok_tables <- sum(vapply(ccs, function(cc) cc %in% names(code_counts), logical(1)))
ok_sig_vec <- valid$matched & is.finite(valid$gdp_pps_pc_eur_2024) &
  is.finite(valid$panel_gdp_pc_2021)
ok_sig <- sum(ok_sig_vec)
r_pib <- stats::cor(valid$gdp_pps_pc_eur_2024[ok_sig_vec],
                    valid$panel_gdp_pc_2021[ok_sig_vec])
r_pib_sp <- stats::cor(valid$gdp_pps_pc_eur_2024[ok_sig_vec],
                       valid$panel_gdp_pc_2021[ok_sig_vec], method = "spearman")
scrape_time <- format(file.info(p_scraped)$mtime, "%Y-%m-%d %H:%M")

# -----------------------------------------------------------------------------
# 2. Palette, styles et helpers
# -----------------------------------------------------------------------------
COL <- list(
  dark = "#1F3864", blue = "#1F4E79", mid = "#2E75B6", light = "#DDEBF7",
  band = "#EEF4FB", green_fill = "#E2EFDA", green_font = "#375623",
  orange_fill = "#FCE4D6", orange_font = "#833C0C",
  yellow_fill = "#FFF2CC", yellow_font = "#7F6000",
  gray_font = "#595959", white = "#FFFFFF", border = "#D9D9D9"
)

st_title <- createStyle(fontSize = 18, fontColour = COL$white, fgFill = COL$dark,
                        textDecoration = "bold", valign = "center", indent = 1)
st_subtitle <- createStyle(fontSize = 11, fontColour = "#404040", fgFill = "#EAF1FB",
                           textDecoration = "italic", valign = "center", indent = 1)
st_section <- createStyle(fontSize = 12, fontColour = COL$white, fgFill = COL$mid,
                          textDecoration = "bold", valign = "center", indent = 1)
st_hdr <- createStyle(fontSize = 10, fontColour = COL$white, fgFill = COL$blue,
                      textDecoration = "bold", halign = "center", valign = "center",
                      wrapText = TRUE)
st_txt <- createStyle(fontSize = 10, fontColour = "#1A1A1A", valign = "center")
st_border <- createStyle(border = "bottom", borderStyle = "thin", borderColour = COL$border)
st_band <- createStyle(fgFill = COL$band)
st_green <- createStyle(fgFill = COL$green_fill, fontColour = COL$green_font,
                        textDecoration = "bold")
st_orange <- createStyle(fgFill = COL$orange_fill, fontColour = COL$orange_font,
                         textDecoration = "bold")
st_row_orange <- createStyle(fgFill = "#FDF0E8")
st_yellow <- createStyle(fgFill = COL$yellow_fill, fontColour = COL$yellow_font,
                         wrapText = TRUE, valign = "center", indent = 1)
st_note <- createStyle(fontSize = 10, fontColour = COL$gray_font,
                       textDecoration = "italic", wrapText = TRUE, valign = "center", indent = 1)
st_label <- createStyle(fontSize = 10, textDecoration = "bold", fontColour = COL$dark,
                        valign = "center", indent = 1)
st_value <- createStyle(fontSize = 11, textDecoration = "bold", fontColour = COL$blue,
                        halign = "center", valign = "center")
st_value_green <- createStyle(fontSize = 11, textDecoration = "bold", fontColour = COL$green_font,
                              fgFill = COL$green_fill, halign = "center", valign = "center")
st_value_orange <- createStyle(fontSize = 11, textDecoration = "bold", fontColour = COL$orange_font,
                               fgFill = COL$orange_fill, halign = "center", valign = "center")
st_detail <- createStyle(fontSize = 10, fontColour = "#404040", valign = "center",
                         wrapText = TRUE, indent = 1)
st_total <- createStyle(fgFill = "#D9E2F3", fontColour = COL$dark, textDecoration = "bold",
                        border = "top", borderStyle = "thin", borderColour = COL$dark)
st_body_b <- createStyle(fontSize = 10, fontColour = "#1A1A1A", valign = "center",
                         border = "bottom", borderStyle = "thin", borderColour = COL$border)
st_num_int <- createStyle(numFmt = "#,##0")
st_num_dec <- createStyle(numFmt = "#,##0.0")
st_num_pct <- createStyle(numFmt = '0" %"')
st_num_3d <- createStyle(numFmt = "0.000")
st_num_2d <- createStyle(numFmt = "0.00")
st_num_pct1 <- createStyle(numFmt = "0.0%")

fr_num <- function(x, digits = 2) {
  sub("\\.", ",", formatC(x, format = "f", digits = digits, big.mark = " "))
}

# Barre de titre / sous-titre / section (fusionnees sur ncol colonnes)
put_bar <- function(wb, sheet, row, text, ncol, style = st_section, height = 22) {
  mergeCells(wb, sheet, cols = 1:ncol, rows = row)
  writeData(wb, sheet, text, startRow = row, startCol = 1)
  addStyle(wb, sheet, style, rows = row, cols = 1:ncol, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sheet, rows = row, heights = height)
}

# Paragraphe fusionne A:ncol avec hauteur adaptee
put_para <- function(wb, sheet, row, text, ncol, style, chars_per_line = 115,
                     min_height = 18) {
  mergeCells(wb, sheet, cols = 1:ncol, rows = row)
  writeData(wb, sheet, text, startRow = row, startCol = 1)
  addStyle(wb, sheet, style, rows = row, cols = 1:ncol, gridExpand = TRUE, stack = TRUE)
  lines <- pmax(1, ceiling(nchar(text) / chars_per_line))
  setRowHeights(wb, sheet, rows = row, heights = max(min_height, 15 * lines + 4))
  invisible(lines)
}

# Style standard d'un tableau de données (en-tête ligne hdr_row, n_rows dessous)
style_data_sheet <- function(wb, sheet, hdr_row, n_rows, n_cols, band = TRUE) {
  addStyle(wb, sheet, st_hdr, rows = hdr_row, cols = 1:n_cols, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sheet, rows = hdr_row, heights = 42)
  if (n_rows > 0) {
    rr <- (hdr_row + 1):(hdr_row + n_rows)
    addStyle(wb, sheet, st_border, rows = rr, cols = 1:n_cols, gridExpand = TRUE, stack = TRUE)
    addStyle(wb, sheet, st_txt, rows = rr, cols = 1:n_cols, gridExpand = TRUE, stack = TRUE)
    if (band) {
      ev <- rr[seq_len(n_rows) %% 2 == 0]
      if (length(ev) > 0) {
        addStyle(wb, sheet, st_band, rows = ev, cols = 1:n_cols, gridExpand = TRUE, stack = TRUE)
      }
    }
  }
}

wb <- createWorkbook()

# -----------------------------------------------------------------------------
# 3. FEUILLE 1 : Lisez-moi
# -----------------------------------------------------------------------------
sh <- "Lisez-moi"
addWorksheet(wb, sh, gridLines = FALSE)
setColWidths(wb, sh, cols = 1:4, widths = c(36, 24, 46, 46))

put_bar(wb, sh, 1, "SCRAPING WEB NUTS 2 - UE-27 (BONUS) : DONNÉES & VALIDATION", 4,
        style = st_title, height = 34)
put_bar(wb, sh, 2, paste0(
  "Données publiques Wikipédia collectées par scraping HTML (sans API) - panel 2001-2021 - ",
  "classeur généré le ", format(Sys.time(), "%Y-%m-%d")), 4,
  style = st_subtitle, height = 22)

# --- Chiffres clés ---
put_bar(wb, sh, 4, "CHIFFRES CLÉS", 4)
writeData(wb, sh, t(c("Indicateur", "Valeur", "Précision")), startRow = 5, startCol = 1,
          colNames = FALSE)
mergeCells(wb, sh, cols = 3:4, rows = 5)
addStyle(wb, sh, st_hdr, rows = 5, cols = 1:4, gridExpand = TRUE, stack = TRUE)
setRowHeights(wb, sh, rows = 5, heights = 24)

kpi_guide <- list(
  list("Régions du panel UE-27", as.character(n_panel),
       "Panel spatial 2001-2021 : 236 régions uniques (27 pays)", st_value),
  list("Régions scrapées (Wikipédia)", as.character(n_scraped),
       "Table PIB 2024 : 245 lignes brutes moins 1 en-tête répétée ; 27 pays ; 0 valeur manquante",
       st_value),
  list("Régions appariées", paste0(n_matched, " / ", n_panel),
       paste0("Taux de correspondance : ", fr_num(match_rate, 2), " %"), st_value_green),
  list("Régions du panel non appariées", as.character(n_unmatched),
       if (n_unmatched == 0) "Aucune région du panel sans correspondance" else
         paste(unmatched$geo, collapse = ", "), st_value_green),
  list("Régions scrapées hors panel", as.character(n_extra),
       "Régions ultrapériphériques : ES70, FRY1-FRY5, PT20, PT30 (exclues du panel UE-27)",
       st_value_orange),
  list("Pages HTML disponibles", paste0(nrow(fetch_df), " / ", nrow(fetch_df)),
       "1 page PIB + 27 pages pays ; HTTP 200 ; cache local data/raw/web_cache/", st_value),
  list("Pages pays avec table code NUTS 2", paste0(n_ok_tables, " / 27"),
       "8 pays sans table exploitable (CY, LV, LT, LU, MT, RO, SK, SI) : codes du panel utilisés",
       st_value),
  list("Valeurs numériques manquantes", "0",
       "5 variables quantitatives sur 244 régions (PIB, PPS, population)", st_value),
  list("Corrélation PIB PPS/hab. 2024 vs panel 2021", fr_num(r_pib, 3),
       paste0("Pearson (n = ", ok_sig, ") ; Spearman = ", fr_num(r_pib_sp, 3),
              " ; indicatif, millésimes différents"), st_value_green)
)
for (i in seq_along(kpi_guide)) {
  r <- 5 + i
  k <- kpi_guide[[i]]
  mergeCells(wb, sh, cols = 3:4, rows = r)
  writeData(wb, sh, k[[1]], startRow = r, startCol = 1)
  writeData(wb, sh, k[[2]], startRow = r, startCol = 2)
  writeData(wb, sh, k[[3]], startRow = r, startCol = 3)
  addStyle(wb, sh, st_border, rows = r, cols = 1:4, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_label, rows = r, cols = 1, stack = TRUE)
  addStyle(wb, sh, k[[4]], rows = r, cols = 2, stack = TRUE)
  addStyle(wb, sh, st_detail, rows = r, cols = 3:4, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sh, rows = r, heights = 24)
}

# --- Contenu du classeur ---
put_bar(wb, sh, 16, "CONTENU DU CLASSEUR (8 FEUILLES)", 4)
writeData(wb, sh, t(c("Feuille", "Rôle", "Contenu / volume")), startRow = 17, startCol = 1,
          colNames = FALSE)
mergeCells(wb, sh, cols = 3:4, rows = 17)
addStyle(wb, sh, st_hdr, rows = 17, cols = 1:4, gridExpand = TRUE, stack = TRUE)
setRowHeights(wb, sh, rows = 17, heights = 24)
sheets_guide <- list(
  c("Lisez-moi", "Guide", "Présentation, chiffres clés, légende des couleurs, sources"),
  c("Synthèse", "Vue d'ensemble", "Indicateurs clés, corrélations avec le panel 2021, régions hors panel, non appariées"),
  c("Données scrapées", "Données collectées", "244 régions : nom source, pays, code NUTS 2, PIB, PPS, population, méthode ; filtre actif"),
  c("Validation panel", "Contrôle par région", "236 régions du panel : données scrapées + variables panel 2021 ; filtre actif"),
  c("Par pays", "Synthèse par pays", "27 pays + total : régions scrapées, panel, appariées, hors panel, taux"),
  c("Stats descriptives", "Statistiques", "6 variables quantitatives : n, moyenne, écart-type, min, Q1, médiane, Q3, max"),
  c("Sources", "Traçabilité", "28 URL Wikipédia, statut HTTP, cache local, taille, table code NUTS 2"),
  c("Méthodologie & limites", "Méthode & précautions", "Démarche en 6 étapes, limites, commande de reproduction")
)
for (i in seq_along(sheets_guide)) {
  r <- 17 + i
  g <- sheets_guide[[i]]
  mergeCells(wb, sh, cols = 3:4, rows = r)
  if (i %% 2 == 0) addStyle(wb, sh, st_band, rows = r, cols = 1:4, gridExpand = TRUE, stack = TRUE)
  writeData(wb, sh, g[1], startRow = r, startCol = 1)
  writeData(wb, sh, g[2], startRow = r, startCol = 2)
  writeData(wb, sh, g[3], startRow = r, startCol = 3)
  addStyle(wb, sh, st_border, rows = r, cols = 1:4, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_label, rows = r, cols = 1, stack = TRUE)
  addStyle(wb, sh, st_txt, rows = r, cols = 2, stack = TRUE)
  addStyle(wb, sh, st_detail, rows = r, cols = 3:4, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sh, rows = r, heights = 24)
}

# --- Legende des couleurs ---
put_bar(wb, sh, 27, "LÉGENDE DES COULEURS", 4)
leg_dark <- createStyle(fgFill = COL$blue, fontColour = COL$white, textDecoration = "bold",
                        halign = "center", valign = "center")
leg_band <- createStyle(fgFill = COL$light, fontColour = COL$dark, textDecoration = "bold",
                        halign = "center", valign = "center")
leg_green <- createStyle(fgFill = COL$green_fill, fontColour = COL$green_font,
                         textDecoration = "bold", halign = "center", valign = "center")
leg_orange <- createStyle(fgFill = COL$orange_fill, fontColour = COL$orange_font,
                          textDecoration = "bold", halign = "center", valign = "center")
leg_yellow <- createStyle(fgFill = COL$yellow_fill, fontColour = COL$yellow_font,
                          textDecoration = "bold", halign = "center", valign = "center")
legend_rows <- list(
  list("Bleu foncé", "En-têtes de tableaux et barres de titre (texte blanc)", leg_dark),
  list("Bleu clair", "Lignes alternées pour faciliter la lecture des tableaux", leg_band),
  list("Vert", "Apparié / dans le panel UE-27 / Oui", leg_green),
  list("Orange", "Hors panel UE-27 / Non / point d'attention", leg_orange),
  list("Jaune", "Remarque importante ou limite méthodologique", leg_yellow)
)
for (i in seq_along(legend_rows)) {
  r <- 27 + i
  lg <- legend_rows[[i]]
  mergeCells(wb, sh, cols = 2:4, rows = r)
  writeData(wb, sh, lg[[1]], startRow = r, startCol = 1)
  writeData(wb, sh, lg[[2]], startRow = r, startCol = 2)
  addStyle(wb, sh, st_border, rows = r, cols = 1:4, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, lg[[3]], rows = r, cols = 1, stack = TRUE)
  addStyle(wb, sh, st_detail, rows = r, cols = 2:4, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sh, rows = r, heights = 22)
}

# --- Source & reproduction ---
put_bar(wb, sh, 34, "SOURCE & REPRODUCTION", 4)
info_rows <- list(
  c("Page PIB (URL)", gdp_url),
  c("Pages pays (URL)", "https://en.wikipedia.org/wiki/NUTS_statistical_regions_of_<Pays>  (27 pages, détail : feuille Sources)"),
  c("Date de collecte", paste0(scrape_time, " (instantané Wikipédia à cette date)")),
  c("Script de collecte", "00_web_scraping_nuts2.R"),
  c("Export Excel", "00_export_web_scraping_excel.R"),
  c("Reproduction", "Rscript 00_web_scraping_nuts2.R  puis  Rscript 00_export_web_scraping_excel.R"),
  c("Classeur produit", "outputs/tables/16_web_scraping_nuts2.xlsx")
)
for (i in seq_along(info_rows)) {
  r <- 34 + i
  inf <- info_rows[[i]]
  mergeCells(wb, sh, cols = 2:4, rows = r)
  writeData(wb, sh, inf[1], startRow = r, startCol = 1)
  writeData(wb, sh, inf[2], startRow = r, startCol = 2)
  addStyle(wb, sh, st_border, rows = r, cols = 1:4, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_label, rows = r, cols = 1, stack = TRUE)
  addStyle(wb, sh, st_txt, rows = r, cols = 2:4, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sh, rows = r, heights = if (nchar(inf[2]) > 85) 30 else 20)
}

put_para(wb, sh, 43, paste0(
  "Important : les données scrapées sont un instantané Wikipédia 2024/2025 (valeurs arrondies ",
  "par la source), alors que le panel couvre 2001-2021. L'appariement code NUTS 2 <-> ligne PIB ",
  "repose sur l'ordre intra-pays de la table, contrôlé par les pages pays. Le taux de 100 % ",
  "mesure l'appariement des régions, pas une identité parfaite des valeurs. ",
  "Voir la feuille Méthodologie & limites."), 4, st_yellow, chars_per_line = 125, min_height = 34)

# -----------------------------------------------------------------------------
# 4. FEUILLE 2 : Synthèse
# -----------------------------------------------------------------------------
sh <- "Synthèse"
addWorksheet(wb, sh, gridLines = FALSE)
setColWidths(wb, sh, cols = 1:6, widths = c(48, 14, 14, 14, 14, 52))

put_bar(wb, sh, 1, "SYNTHÈSE - SCRAPING WEB NUTS 2 (UE-27)", 6, style = st_title, height = 32)
put_bar(wb, sh, 2, paste0(
  "Données Wikipédia 2024/2025 (scraping HTML, sans API) comparées au panel 2001-2021 - collecte du ",
  scrape_time), 6, style = st_subtitle, height = 20)

# Indicateurs clés
put_bar(wb, sh, 4, "INDICATEURS CLÉS", 6)
writeData(wb, sh, t(c("Indicateur", "Valeur", "Commentaire")), startRow = 5, startCol = 1,
          colNames = FALSE)
mergeCells(wb, sh, cols = 3:6, rows = 5)
addStyle(wb, sh, st_hdr, rows = 5, cols = 1:6, gridExpand = TRUE, stack = TRUE)
setRowHeights(wb, sh, rows = 5, heights = 22)
kpi_syn <- list(
  list("Régions du panel UE-27", as.character(n_panel),
       "Panel spatial 2001-2021 : 236 régions uniques (27 pays)", st_value),
  list("Régions scrapées (Wikipédia)", as.character(n_scraped),
       "Table PIB 2024 : 244 lignes (245 brutes moins 1 en-tête répétée), 27 pays, 0 valeur manquante",
       st_value),
  list("Régions appariées", paste0(n_matched, " / ", n_panel),
       paste0("Taux de correspondance : ", fr_num(match_rate, 2), " %"), st_value_green),
  list("Régions du panel non appariées", as.character(n_unmatched),
       if (n_unmatched == 0) "Aucune" else paste(unmatched$geo, collapse = ", "),
       st_value_green),
  list("Régions scrapées hors panel", as.character(n_extra),
       "Régions ultrapériphériques exclues du panel UE-27 (détail ci-dessous)", st_value_orange),
  list("Pages HTML disponibles", paste0(nrow(fetch_df), " / ", nrow(fetch_df)),
       "1 page PIB + 27 pages pays ; HTTP 200 ; cache local data/raw/web_cache/", st_value),
  list("Pages pays avec table code NUTS 2", paste0(n_ok_tables, " / 27"),
       "8 pays sans table exploitable (CY, LV, LT, LU, MT, RO, SK, SI) : codes du panel utilisés",
       st_value),
  list("Valeurs numériques manquantes", "0",
       "5 variables quantitatives sur 244 régions", st_value),
  list("Corrélation PIB PPS/hab. 2024 vs panel 2021", fr_num(r_pib, 3),
       paste0("Pearson (n = ", ok_sig, ") ; Spearman = ", fr_num(r_pib_sp, 3),
              " ; corrélation indicative (millésimes différents)"), st_value_green)
)
for (i in seq_along(kpi_syn)) {
  r <- 5 + i
  k <- kpi_syn[[i]]
  mergeCells(wb, sh, cols = 3:6, rows = r)
  if (i %% 2 == 0) addStyle(wb, sh, st_band, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
  writeData(wb, sh, k[[1]], startRow = r, startCol = 1)
  writeData(wb, sh, k[[2]], startRow = r, startCol = 2)
  writeData(wb, sh, k[[3]], startRow = r, startCol = 3)
  addStyle(wb, sh, st_border, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_label, rows = r, cols = 1, stack = TRUE)
  addStyle(wb, sh, k[[4]], rows = r, cols = 2, stack = TRUE)
  addStyle(wb, sh, st_detail, rows = r, cols = 3:6, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sh, rows = r, heights = 23)
}

# Corrélations
r0 <- 16
put_bar(wb, sh, r0, "CORRÉLATIONS RAPIDES AVEC LE PANEL (2021)", 6)
writeData(wb, sh, t(c("Paire de variables", "n", "Pearson", "Spearman", "Lecture")),
          startRow = r0 + 1, startCol = 1, colNames = FALSE)
mergeCells(wb, sh, cols = 5:6, rows = r0 + 1)
addStyle(wb, sh, st_hdr, rows = r0 + 1, cols = 1:6, gridExpand = TRUE, stack = TRUE)
setRowHeights(wb, sh, rows = r0 + 1, heights = 24)
for (i in seq_len(nrow(cor_df))) {
  r <- r0 + 1 + i
  mergeCells(wb, sh, cols = 5:6, rows = r)
  if (i %% 2 == 0) addStyle(wb, sh, st_band, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
  writeData(wb, sh, cor_df$Paire[i], startRow = r, startCol = 1)
  writeData(wb, sh, as.integer(cor_df$n[i]), startRow = r, startCol = 2)
  writeData(wb, sh, cor_df$Pearson[i], startRow = r, startCol = 3)
  writeData(wb, sh, cor_df$Spearman[i], startRow = r, startCol = 4)
  writeData(wb, sh, cor_df$Lecture[i], startRow = r, startCol = 5)
  addStyle(wb, sh, st_border, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_txt, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_num_int, rows = r, cols = 2, stack = TRUE)
  addStyle(wb, sh, st_num_3d, rows = r, cols = 3:4, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_txt, rows = r, cols = 2:4, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sh, rows = r, heights = 22)
}

# Régions hors panel
r0 <- 22
put_bar(wb, sh, r0, paste0("RÉGIONS SCRAPÉES HORS PANEL (", n_extra, ") - EXCLUES DU PANEL UE-27"), 6)
writeData(wb, sh, t(c("Région (source)", "Code NUTS 2", "Pays", "Code pays", "Statut", "Commentaire")),
          startRow = r0 + 1, startCol = 1, colNames = FALSE)
addStyle(wb, sh, st_hdr, rows = r0 + 1, cols = 1:6, gridExpand = TRUE, stack = TRUE)
setRowHeights(wb, sh, rows = r0 + 1, heights = 30)
if (nrow(extra) > 0) {
  for (i in seq_len(nrow(extra))) {
    r <- r0 + 1 + i
    writeData(wb, sh, extra$region[i], startRow = r, startCol = 1)
    writeData(wb, sh, extra$nuts2_code[i], startRow = r, startCol = 2)
    writeData(wb, sh, extra$country[i], startRow = r, startCol = 3)
    writeData(wb, sh, extra$country_code[i], startRow = r, startCol = 4)
    writeData(wb, sh, "Hors panel", startRow = r, startCol = 5)
    writeData(wb, sh, "Région ultrapériphérique exclue du panel UE-27", startRow = r, startCol = 6)
    addStyle(wb, sh, st_row_orange, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
    addStyle(wb, sh, st_border, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
    addStyle(wb, sh, st_txt, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
    addStyle(wb, sh, st_orange, rows = r, cols = 5, stack = TRUE)
    addStyle(wb, sh, st_txt, rows = r, cols = 5, stack = TRUE)
    setRowHeights(wb, sh, rows = r, heights = 20)
  }
}

# Régions du panel non appariées
r0 <- r0 + nrow(extra) + 3
put_bar(wb, sh, r0, paste0("RÉGIONS DU PANEL NON APPARIÉES (", n_unmatched, ")"), 6)
st_ok <- createStyle(fgFill = COL$green_fill, fontColour = COL$green_font,
                     textDecoration = "bold", wrapText = TRUE, valign = "center", indent = 1)
if (n_unmatched == 0) {
  put_para(wb, sh, r0 + 1, paste0(
    "Aucune : les ", n_matched, " régions du panel sur ", n_panel,
    " sont appariées à une ligne de la table PIB (", fr_num(match_rate, 2), " %)."),
    ncol = 6, style = st_ok, min_height = 22)
  r0 <- r0 + 1
} else {
  for (i in seq_len(nrow(unmatched))) {
    put_para(wb, sh, r0 + i, paste0(unmatched$geo[i], " - ", unmatched$nuts_name[i],
                                    " (", unmatched$country_code[i], ")"), 6, st_orange, min_height = 18)
  }
  r0 <- r0 + nrow(unmatched)
}

# Source principale
r0 <- r0 + 2
put_bar(wb, sh, r0, "SOURCE PRINCIPALE & REPRODUCTION", 6)
src_syn <- list(
  c("Page PIB (Wikipédia)", gdp_url),
  c("Pages pays (Wikipédia)", "27 pages 'NUTS statistical regions of <Pays>' (détail : feuille Sources)"),
  c("Date de collecte", scrape_time),
  c("Script", "00_web_scraping_nuts2.R  |  export : 00_export_web_scraping_excel.R")
)
for (i in seq_along(src_syn)) {
  r <- r0 + i
  mergeCells(wb, sh, cols = 2:6, rows = r)
  writeData(wb, sh, src_syn[[i]][1], startRow = r, startCol = 1)
  writeData(wb, sh, src_syn[[i]][2], startRow = r, startCol = 2)
  addStyle(wb, sh, st_border, rows = r, cols = 1:6, gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_label, rows = r, cols = 1, stack = TRUE)
  addStyle(wb, sh, st_txt, rows = r, cols = 2:6, gridExpand = TRUE, stack = TRUE)
  setRowHeights(wb, sh, rows = r, heights = 20)
}
r0 <- r0 + length(src_syn) + 2
put_para(wb, sh, r0, paste0(
  "À retenir : l'appariement se fait par code NUTS 2 et repose sur l'ordre intra-pays de la table PIB ",
  "(contrôlé par les pages pays). Les données scrapées sont un instantané 2024/2025 arrondi, à comparer ",
  "avec prudence au panel 2001-2021. Voir la feuille Méthodologie & limites."),
  ncol = 6, style = st_yellow, chars_per_line = 120, min_height = 34)

# -----------------------------------------------------------------------------
# 5. FEUILLE 3 : Données scrapées (244 régions)
# -----------------------------------------------------------------------------
sh <- "Données scrapées"
addWorksheet(wb, sh, gridLines = FALSE)
sc <- data.frame(
  scraped$region, scraped$country, scraped$country_code, scraped$nuts2_code,
  scraped$gdp_nominal_meur_2024, scraped$gdp_pps_meur_2024,
  scraped$gdp_pps_pc_eur_2024, scraped$gdp_pps_pc_pct_eu_2024,
  scraped$population_millions_2025, scraped$population_2025,
  scraped$match_method, ifelse(scraped$in_panel, "Oui", "Non"), gdp_url,
  check.names = FALSE, stringsAsFactors = FALSE
)
names(sc) <- c(
  "Région (source)", "Pays", "Code pays", "Code NUTS 2",
  "PIB nominal 2024 (M€)", "PIB PPS 2024 (M€)", "PIB PPS/hab. 2024 (€)",
  "PIB PPS/hab. 2024 (% moy. UE)", "Population 2025 (millions)",
  "Population 2025 (habitants)", "Méthode d'appariement", "Dans le panel UE-27",
  "URL source"
)
writeData(wb, sh, sc, startRow = 1, startCol = 1, colNames = TRUE)
style_data_sheet(wb, sh, 1, nrow(sc), ncol(sc), band = TRUE)
setColWidths(wb, sh, cols = 1:ncol(sc),
             widths = c(40, 14, 10, 11, 14, 14, 14, 15, 14, 15, 46, 13, 66))
setRowHeights(wb, sh, rows = 1, heights = 46)
rows_sc <- 2:(nrow(sc) + 1)
for (cl_i in c(5, 6, 7, 10)) {
  addStyle(wb, sh, st_num_int, rows = rows_sc, cols = cl_i, gridExpand = TRUE, stack = TRUE)
}
addStyle(wb, sh, st_num_pct, rows = rows_sc, cols = 8, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_num_dec, rows = rows_sc, cols = 9, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, createStyle(halign = "center"), rows = rows_sc, cols = c(3, 4, 12),
         gridExpand = TRUE, stack = TRUE)
# Lignes hors panel : fond orange tres clair + statut orange
i_extra <- which(!scraped$in_panel)
if (length(i_extra) > 0) {
  r_ex <- i_extra + 1
  addStyle(wb, sh, st_row_orange, rows = r_ex, cols = 1:ncol(sc), gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_orange, rows = r_ex, cols = 12, stack = TRUE)
}
i_in <- which(scraped$in_panel)
if (length(i_in) > 0) {
  addStyle(wb, sh, st_green, rows = i_in + 1, cols = 12, stack = TRUE)
}
addStyle(wb, sh, createStyle(halign = "center", textDecoration = "bold"),
         rows = 2:(nrow(sc) + 1), cols = 12, gridExpand = TRUE, stack = TRUE)
freezePane(wb, sh, firstActiveRow = 2, firstActiveCol = 5)
addFilter(wb, sh, row = 1, cols = 1:ncol(sc))

# -----------------------------------------------------------------------------
# 6. FEUILLE 4 : Validation panel (236 régions)
# -----------------------------------------------------------------------------
sh <- "Validation panel"
addWorksheet(wb, sh, gridLines = FALSE)
vp <- data.frame(
  valid$geo, valid$nuts_name, valid$country_code,
  ifelse(valid$matched, "Oui", "Non"),
  valid$match_method, valid$scraped_nuts2_code, valid$scraped_region, valid$scraped_country,
  valid$gdp_nominal_meur_2024, valid$gdp_pps_meur_2024, valid$gdp_pps_pc_eur_2024,
  valid$gdp_pps_pc_pct_eu_2024, valid$population_millions_2025, valid$population_2025,
  valid$panel_gdp_pc_2021, valid$panel_jan_2021, valid$panel_pop_log, valid$panel_popg_2021,
  check.names = FALSE, stringsAsFactors = FALSE
)
names(vp) <- c(
  "Code NUTS 2 (geo)", "Nom NUTS 2 (panel)", "Code pays", "Appariée",
  "Méthode d'appariement", "Code NUTS 2 (scrapé)", "Région (scrapée)", "Pays (scrapé)",
  "PIB nominal 2024 (M€)", "PIB PPS 2024 (M€)", "PIB PPS/hab. 2024 (€)",
  "PIB PPS/hab. 2024 (% moy. UE)", "Population 2025 (millions)",
  "Population 2025 (habitants)", "PIB/hab. panel 2021 (€)",
  "Population 1er janv. 2021 (panel)", "pop (panel) = ln(0,05 + n_it)",
  "Croissance pop. panel 2021 (%)"
)
writeData(wb, sh, vp, startRow = 1, startCol = 1, colNames = TRUE)
style_data_sheet(wb, sh, 1, nrow(vp), ncol(vp), band = TRUE)
setColWidths(wb, sh, cols = 1:ncol(vp),
             widths = c(14, 38, 10, 11, 46, 14, 40, 14, 14, 14, 14, 15, 14, 15, 14, 16, 16, 14))
setRowHeights(wb, sh, rows = 1, heights = 46)
rows_vp <- 2:(nrow(vp) + 1)
for (cl_i in c(9, 10, 11, 14, 15, 16)) {
  addStyle(wb, sh, st_num_int, rows = rows_vp, cols = cl_i, gridExpand = TRUE, stack = TRUE)
}
addStyle(wb, sh, st_num_pct, rows = rows_vp, cols = 12, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_num_dec, rows = rows_vp, cols = 13, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_num_3d, rows = rows_vp, cols = 17, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_num_2d, rows = rows_vp, cols = 18, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, createStyle(halign = "center"), rows = rows_vp, cols = c(1, 3, 4, 6),
         gridExpand = TRUE, stack = TRUE)
i_unm <- which(!valid$matched)
if (length(i_unm) > 0) {
  r_un <- i_unm + 1
  addStyle(wb, sh, st_row_orange, rows = r_un, cols = 1:ncol(vp), gridExpand = TRUE, stack = TRUE)
  addStyle(wb, sh, st_orange, rows = r_un, cols = 4, stack = TRUE)
}
i_ma <- which(valid$matched)
if (length(i_ma) > 0) {
  addStyle(wb, sh, st_green, rows = i_ma + 1, cols = 4, stack = TRUE)
}
addStyle(wb, sh, createStyle(halign = "center", textDecoration = "bold"),
         rows = rows_vp, cols = 4, gridExpand = TRUE, stack = TRUE)
freezePane(wb, sh, firstActiveRow = 2, firstActiveCol = 4)
addFilter(wb, sh, row = 1, cols = 1:ncol(vp))

# -----------------------------------------------------------------------------
# 7. FEUILLE 5 : Par pays (27 pays + total)
# -----------------------------------------------------------------------------
sh <- "Par pays"
names(by_country)[2:7] <- c("Code", "Régions scrapées", "Régions du panel",
                            "Régions appariées", "Hors panel", "Taux de correspondance")
addWorksheet(wb, sh, gridLines = FALSE)
writeData(wb, sh, by_country, startRow = 1, startCol = 1, colNames = TRUE)
style_data_sheet(wb, sh, 1, nrow(by_country), ncol(by_country), band = TRUE)
setColWidths(wb, sh, cols = 1:7, widths = c(24, 9, 15, 15, 15, 12, 20))
setRowHeights(wb, sh, rows = 1, heights = 36)
rows_bc <- 2:(nrow(by_country) + 1)
addStyle(wb, sh, st_num_int, rows = rows_bc, cols = 3:6, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_num_pct1, rows = rows_bc, cols = 7, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, createStyle(halign = "center"), rows = rows_bc, cols = c(2, 3, 4, 5, 6, 7),
         gridExpand = TRUE, stack = TRUE)
# Pays avec régions hors panel : cellule orange
r_ex_pays <- which(by_country$`Hors panel` > 0) + 1
if (length(r_ex_pays) > 0) {
  addStyle(wb, sh, st_orange, rows = r_ex_pays, cols = 6, stack = TRUE)
}
# Taux : vert si 100 %, orange sinon
r_full <- which(!is.na(by_country$Taux) & by_country$Taux >= 1) + 1
r_part <- which(!is.na(by_country$Taux) & by_country$Taux < 1) + 1
if (length(r_full) > 0) addStyle(wb, sh, st_green, rows = r_full, cols = 7, stack = TRUE)
if (length(r_part) > 0) addStyle(wb, sh, st_orange, rows = r_part, cols = 7, stack = TRUE)
# Ligne total
r_tot <- nrow(by_country) + 1
addStyle(wb, sh, st_total, rows = r_tot, cols = 1:7, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, createStyle(textDecoration = "bold", fontColour = COL$dark), rows = r_tot,
         cols = 1:7, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, createStyle(halign = "center"), rows = r_tot, cols = 2:7, gridExpand = TRUE,
         stack = TRUE)
addStyle(wb, sh, st_num_int, rows = r_tot, cols = 3:6, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_num_pct1, rows = r_tot, cols = 7, stack = TRUE)
freezePane(wb, sh, firstActiveRow = 2)

put_para(wb, sh, nrow(by_country) + 3, paste0(
  "Lecture : le taux de correspondance = régions appariées / régions du panel. ",
  "100 % signifie que chaque région du panel a une ligne dans la table PIB scrapée. ",
  "Les ", n_extra, " régions hors panel sont des régions ultrapériphériques ",
  "(ES70, FRY1-FRY5, PT20, PT30) exclues du panel UE-27."),
  ncol = 7, style = st_yellow, chars_per_line = 125, min_height = 32)
put_para(wb, sh, nrow(by_country) + 5, paste0(
  "Tri : ordre alphabétique des codes pays. La ligne TOTAL UE-27 est grisée en bleu. ",
  "Source : feuilles Données scrapées et Validation panel."),
  ncol = 7, style = st_note, chars_per_line = 125, min_height = 18)

# -----------------------------------------------------------------------------
# 8. FEUILLE 6 : Stats descriptives
# -----------------------------------------------------------------------------
sh <- "Stats descriptives"
addWorksheet(wb, sh, gridLines = FALSE)
put_bar(wb, sh, 1, "STATISTIQUES DESCRIPTIVES - 244 RÉGIONS SCRAPÉES (WIKIPÉDIA 2024/2025)",
        9, style = st_title, height = 30)
put_para(wb, sh, 2, paste0(
  "6 variables quantitatives de la table PIB (feuille Données scrapées). ",
  "Les unités sont indiquées dans le nom de chaque variable. ",
  "Moyennes, écarts-types, quartiles et médianes calculés sur les 244 régions."),
  9, st_note, chars_per_line = 150, min_height = 20)
writeData(wb, sh, desc_df, startRow = 4, startCol = 1, colNames = TRUE)
style_data_sheet(wb, sh, 4, nrow(desc_df), ncol(desc_df), band = TRUE)
setRowHeights(wb, sh, rows = 4, heights = 28)
setColWidths(wb, sh, cols = 1:9, widths = c(40, 8, 13, 13, 13, 11, 11, 11, 11))
rows_d <- 5:(4 + nrow(desc_df))
addStyle(wb, sh, st_num_dec, rows = rows_d, cols = 3:9, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_num_int, rows = rows_d, cols = 2, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, createStyle(halign = "center"), rows = rows_d, cols = 2, stack = TRUE)
freezePane(wb, sh, firstActiveRow = 5)

# -----------------------------------------------------------------------------
# 9. FEUILLE 7 : Sources (28 pages)
# -----------------------------------------------------------------------------
sh <- "Sources"
addWorksheet(wb, sh, gridLines = FALSE)
src <- do.call(rbind, lapply(seq_len(nrow(fetch_df)), function(i) {
  key <- fetch_df$key[i]
  if (identical(key, "wikipedia_gdp_regions_eu")) {
    cc <- "UE-27"
    type <- "Page PIB (source principale)"
    desc <- "List of European Union régions by GDP"
    tstat <- "Oui (table PIB : 244 régions)"
  } else {
    cc <- sub("^wikipedia_nuts2_", "", key)
    type <- "Page pays NUTS 2"
    title <- sub("^.*/wiki/", "", fetch_df$url[i])
    desc <- gsub("_", " ", title)
    tstat <- if (cc %in% names(code_counts)) {
      sprintf("Oui (%d codes)", code_counts[[cc]])
    } else "Non (codes du panel utilisés)"
  }
  data.frame(
    Type = type, `Code pays` = cc, Page = desc, URL = fetch_df$url[i],
    `Statut HTTP` = "HTTP 200", Source = "Cache local",
    `Fichier en cache` = paste0("data/raw/web_cache/", fetch_df$file[i]),
    `Taille (octets)` = fetch_df$size[i], `Table code NUTS 2` = tstat,
    check.names = FALSE, stringsAsFactors = FALSE
  )
}))
writeData(wb, sh, src, startRow = 1, startCol = 1, colNames = TRUE)
style_data_sheet(wb, sh, 1, nrow(src), ncol(src), band = TRUE)
setColWidths(wb, sh, cols = 1:9, widths = c(30, 10, 50, 80, 12, 13, 36, 13, 30))
setRowHeights(wb, sh, rows = 1, heights = 38)
rows_src <- 2:(nrow(src) + 1)
addStyle(wb, sh, st_num_int, rows = rows_src, cols = 8, gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, createStyle(halign = "center"), rows = rows_src, cols = c(2, 5, 6),
         gridExpand = TRUE, stack = TRUE)
addStyle(wb, sh, st_green, rows = rows_src, cols = 5, stack = TRUE)
addStyle(wb, sh, createStyle(halign = "center"), rows = rows_src, cols = 5, stack = TRUE)
i_ok <- grep("^Oui", src$`Table code NUTS 2`)
if (length(i_ok) > 0) {
  addStyle(wb, sh, st_green, rows = i_ok + 1, cols = 9, stack = TRUE)
}
i_no <- grep("^Non", src$`Table code NUTS 2`)
if (length(i_no) > 0) {
  addStyle(wb, sh, st_orange, rows = i_no + 1, cols = 9, stack = TRUE)
}
freezePane(wb, sh, firstActiveRow = 2, firstActiveCol = 3)
addFilter(wb, sh, row = 1, cols = 1:ncol(src))
put_para(wb, sh, nrow(src) + 3, paste0(
  "Traçabilité : 28 pages HTML (1 page PIB + 27 pages pays) récupérées en HTTP 200 avec un ",
  "User-Agent descriptif, timeout 30 s, jusqu'a 3 tentatives et une pause de 5 s entre requetes, ",
  "puis stockees dans data/raw/web_cache/ (source = cache local). ",
  "19 pages pays fournissent une table code NUTS 2 exploitable ; 8 non (codes du panel utilisés). ",
  "Aucune API Wikipédia n'est utilisée."),
  ncol = 9, style = st_note, chars_per_line = 150, min_height = 30)
log_msg_note <- paste0("Feuille Sources : ", nrow(src), " pages ; ", n_ok_tables,
                       " pages pays avec table code NUTS 2 (+ page PIB).")

# -----------------------------------------------------------------------------
# 10. FEUILLE 8 : Méthodologie & limites
# -----------------------------------------------------------------------------
sh <- "Méthodologie & limites"
addWorksheet(wb, sh, gridLines = FALSE)
setColWidths(wb, sh, cols = 1, widths = 142)
st_para <- createStyle(fontSize = 10, fontColour = "#1A1A1A", wrapText = TRUE,
                       valign = "top", indent = 1)
st_bullet <- createStyle(fontSize = 10, fontColour = "#1A1A1A", wrapText = TRUE,
                         valign = "top", indent = 2)

put_bar(wb, sh, 1, "MÉTHODOLOGIE & LIMITES - SCRAPING WEB NUTS 2 (UE-27)", 1,
        style = st_title, height = 32)
r <- 3

put_bar(wb, sh, r, "1. OBJECTIF", 1); r <- r + 1
put_para(wb, sh, r, paste0(
  "Collecter par scraping HTML (sans API) des données publiques Wikipédia sur les régions ",
  "NUTS 2 de l'UE-27 (PIB, PIB PPS, PIB PPS par habitant, % moyenne UE, population) et les ",
  "comparer, en lecture seule, au panel spatial 2001-2021 (236 régions). ",
  "Ce classeur est une mise en forme des sorties de 00_web_scraping_nuts2.R : aucune valeur ",
  "n'est modifiée ni inventée."),
  1, st_para, chars_per_line = 128, min_height = 30)
r <- r + 2

put_bar(wb, sh, r, "2. DÉMARCHE (SCRIPT 00_web_scraping_nuts2.R)", 1); r <- r + 1
steps <- c(
  "Étape 1 - Téléchargement des 28 pages HTML Wikipédia (1 page PIB + 27 pages pays) avec httr2 : User-Agent descriptif, timeout 30 s, 3 tentatives, pause de 5 s entre requêtes, cache local dans data/raw/web_cache/ (option REFRESH_WEB <- FALSE).",
  "Étape 2 - Extraction des tableaux HTML avec xml2::read_html, rvest::html_elements(..., \"table\") et rvest::html_table (aucune API).",
  "Étape 3 - Nettoyage : UTF-8, espaces, notes [1], virgules de milliers, conversion numérique ; 245 lignes brutes -> 244 régions (1 en-tête répété retiré), 0 valeur numérique manquante.",
  "Étape 4 - Récupération des codes NUTS 2 depuis les pages pays (19/27 exploitables) ; pour 8 pays sans table (CY, LV, LT, LU, MT, RO, SK, SI), utilisation des codes du panel à effectifs identiques vérifiés.",
  "Étape 5 - Appariement par code NUTS 2 avec le panel (236 régions) : 236/236 appariées (100,00 %) ; 8 régions scrapées hors panel (ultrapériphériques : ES70, FRY1-FRY5, PT20, PT30).",
  "Étape 6 - Statistiques descriptives et corrélations indicatives avec le panel 2021 (feuille Synthèse)."
)
for (s in steps) {
  put_para(wb, sh, r, paste0("• ", s), 1, st_bullet, chars_per_line = 124, min_height = 18)
  r <- r + 1
}
r <- r + 1

put_bar(wb, sh, r, "3. LIMITES", 1); r <- r + 1
lim_lines <- character(0)
i8 <- grep("^8\\. LIMITES", summary_txt)
i9 <- grep("^9\\. FICHIERS ECRITS", summary_txt)
if (length(i8) == 1 && length(i9) == 1 && i9 > i8 + 1) {
  raw_lim <- trimws(summary_txt[(i8 + 1):(i9 - 1)])
  raw_lim <- raw_lim[nzchar(raw_lim)]
  for (ln in raw_lim) {
    if (startsWith(ln, "- ")) {
      lim_lines <- c(lim_lines, sub("^- ", "", ln))
    } else if (length(lim_lines) > 0) {
      lim_lines[length(lim_lines)] <- paste(lim_lines[length(lim_lines)], ln)
    }
  }
}
if (length(lim_lines) > 0) {
  lim_fix <- c(
    "Donnees" = "Données", "Wikipedia" = "Wikipédia",
    "instantane" = "instantané", "revision" = "révision",
    " d'execution" = " d'exécution", "annees" = "années",
    " present " = " présent ", "scrapee" = "scrapée",
    "metadonnees" = "métadonnées", "libelles" = "libellés",
    "libelle" = "libellé", "ecarts" = "écarts",
    " utilises" = " utilisés", "scrapees" = "scrapées",
    "ultrapheripheriques" = "ultrapériphériques",
    "comptees" = "comptées", "Suede" = "Suède",
    "incompletes" = "incomplètes", "coherente" = "cohérente",
    "utilisee" = "utilisée", "verifies" = "vérifiés",
    "exprimee" = "exprimée", "Acces" = "Accès", "reseau" = "réseau",
    "controle" = "contrôlé"
  )
  for (nm in names(lim_fix)) lim_lines <- gsub(nm, lim_fix[[nm]], lim_lines, fixed = TRUE)
  lim_lines <- gsub("(?<![_A-Za-z])regions(?![_A-Za-z])", "régions", lim_lines, perl = TRUE)
  lim_lines <- gsub("(?<![_A-Za-z])region(?![_A-Za-z])", "région", lim_lines, perl = TRUE)
  lim_lines <- gsub("(?<![_A-Za-z])ete(?![_A-Za-z])", "été", lim_lines, perl = TRUE)
  lim_lines <- gsub(" a la date", " à la date", lim_lines, fixed = TRUE)
}
if (length(lim_lines) == 0) {
  lim_lines <- c(
    "Instantané Wikipédia 2024/2025 (valeurs arrondies) alors que le panel couvre 2001-2021.",
    "La table PIB ne contient ni capitale ni statut de région.",
    "Appariement code NUTS 2 <-> ligne PIB par ordre intra-pays, contrôlé par les libellés des pages pays.",
    "8 pages pays sans table code : codes du panel utilisés.",
    "8 régions ultrapériphériques scrapées hors panel, exclues du taux.",
    "Le taux de 100 % mesure l'appariement des régions, pas une identité parfaite des valeurs."
  )
}
for (b in lim_lines) {
  put_para(wb, sh, r, paste0("• ", b), 1, st_bullet, chars_per_line = 124, min_height = 18)
  r <- r + 1
}
r <- r + 1

put_bar(wb, sh, r, "4. REPRODUCTION", 1); r <- r + 1
repro <- c(
  "Rscript 00_web_scraping_nuts2.R  (collecte HTML, cache local ; passer REFRESH_WEB à TRUE pour forcer le re-téléchargement)",
  "Rscript 00_export_web_scraping_excel.R  (construction de ce classeur à partir des CSV/TXT/log)",
  "Sorties du scraping : data/raw/web_scraped_nuts2.csv ; outputs/tables/16_web_scraping_validation.csv ; outputs/tables/16_web_scraping_summary.txt ; outputs/logs/run00_web_scraping.log",
  "Classeur produit : outputs/tables/16_web_scraping_nuts2.xlsx (ce fichier)"
)
for (s in repro) {
  put_para(wb, sh, r, paste0("• ", s), 1, st_bullet, chars_per_line = 124, min_height = 18)
  r <- r + 1
}
r <- r + 1

put_bar(wb, sh, r, "5. FICHIERS SOURCES & TRACABILITÉ", 1); r <- r + 1
src_info <- c(
  paste0("Page PIB : ", gdp_url),
  "Pages pays : https://en.wikipedia.org/wiki/NUTS_statistical_regions_of_<Pays> (27 pages ; détail des URL dans la feuille Sources)",
  paste0("Date de collecte (horodatage du CSV scrapé) : ", scrape_time),
  paste0("Contrôles : ", nrow(fetch_df), " pages HTTP 200 ; ", n_scraped, " régions scrapées ; ",
         n_panel, " régions du panel ; ", n_matched, " appariées (", fr_num(match_rate, 2),
         " %) ; ", n_extra, " hors panel ; ", n_unmatched, " non appariées.")
)
for (s in src_info) {
  put_para(wb, sh, r, paste0("• ", s), 1, st_bullet, chars_per_line = 124, min_height = 18)
  r <- r + 1
}

# -----------------------------------------------------------------------------
# 11. Sauvegarde du classeur
# -----------------------------------------------------------------------------
out_dir <- dirname(p_out)
if (!dir.exists(out_dir)) dir.create(out_dir, recursive = TRUE)
saveWorkbook(wb, p_out, overwrite = TRUE)

cat("Classeur Excel écrit :", p_out, "\n")
cat("Taille :", format(file.info(p_out)$size, big.mark = " "), "octets\n")
cat("Feuilles :\n")
for (s in names(wb)) cat("  -", s, "\n")
cat(log_msg_note, "\n")



