# Export des données géographiques du projet vers public/geo/ (lecture seule côté projet).
# Source : ../data/processed/*.rds, *.csv et ../outputs/tables/07_lisa_clusters.csv
suppressPackageStartupMessages({ library(sf); library(readr); library(dplyr) })
options(stringsAsFactors = FALSE)

out_dir <- "public/geo"
dir.create(out_dir, showWarnings = FALSE, recursive = TRUE)

## 1. Contours NUTS-2 simplifiés (EPSG:3035 -> WGS84 lon/lat) ------------------
nuts <- readRDS("../data/processed/nuts2_sf.rds")
cat("Régions:", nrow(nuts), "| CRS source:", st_crs(nuts)$input, "\n")
n_vert <- function(g) sum(vapply(g, function(p) nrow(p), integer(1)))
# st_simplify travaille en mètres dans EPSG:3035 (LAEA), puis on reprojette en lon/lat.
nuts_s <- st_simplify(nuts, dTolerance = 3000, preserveTopology = TRUE)
nuts_ll <- st_transform(nuts_s, 4326)
nuts_ll <- nuts_ll[, c("NUTS_ID", "NUTS_NAME", "CNTR_CODE", "geometry")]
st_write(
  nuts_ll, file.path(out_dir, "nuts2.geojson"), driver = "GeoJSON",
  layer_options = c("COORDINATE_PRECISION=4", "RFC7946=YES"), delete_dsn = TRUE, quiet = TRUE
)
cat("GeoJSON écrit :", file.info(file.path(out_dir, "nuts2.geojson"))$size, "octets\n")
cat("Emprise lon/lat :\n"); print(st_bbox(nuts_ll))
# Centroïdes (point sur la surface) pour placer étiquettes et lignes de rappel
cen <- st_coordinates(st_point_on_surface(st_geometry(nuts_ll)))
cen_df <- data.frame(geo = nuts_ll$NUTS_ID, lon = round(cen[, 1], 4), lat = round(cen[, 2], 4))

## 2. PIB/hab. et croissance par année -----------------------------------------
p <- read_csv("../data/processed/panel_2001_2021.csv", show_col_types = FALSE)
years <- sort(unique(p$year))
geos <- nuts_ll$NUTS_ID
num <- function(v) vapply(v, function(z) if (is.na(z)) "null" else format(z, scientific = FALSE, trim = TRUE), character(1))
regions <- vapply(geos, function(gg) {
  d <- p[p$geo == gg, ]
  d <- d[order(d$year), ]
  stopifnot(nrow(d) == length(years))
  gdp <- num(round(d$gdp_pc))
  gr <- num(round(d$g, 4))
  n0 <- num(round(d$lny0, 4))
  sprintf('{"gdp":[%s],"g":[%s],"lny0":[%s]}', paste(gdp, collapse = ","), paste(gr, collapse = ","), paste(n0, collapse = ","))
}, character(1))
cent <- vapply(geos, function(gg) {
  r <- cen_df[cen_df$geo == gg, ]
  sprintf("[%.4f,%.4f]", r$lon, r$lat)
}, character(1))
json_panel <- sprintf(
  '{"years":[%s],"regions":{%s},"centroids":{%s}}',
  paste(years, collapse = ","),
  paste(sprintf('"%s":%s', geos, regions), collapse = ","),
  paste(sprintf('"%s":%s', geos, cent), collapse = ",")
)
writeLines(json_panel, file.path(out_dir, "panel_years.json"), useBytes = TRUE)
cat("panel_years.json :", file.info(file.path(out_dir, "panel_years.json"))$size, "octets\n")

## 3. Graphe de voisinage k = 5 --------------------------------------------------
e <- read_csv("../data/processed/weights_knn5_edges.csv", show_col_types = FALSE)
pairs <- e %>% transmute(a = pmin(geo, voisin), b = pmax(geo, voisin)) %>% distinct() %>% arrange(a, b)
nb <- e %>% arrange(geo, rank) %>% group_by(geo) %>% summarise(v = paste(sprintf('"%s"', voisin), collapse = ","), .groups = "drop")
json_edges <- sprintf(
  '{"k":5,"weight":0.2,"edges":[%s],"neighbors":{%s}}',
  paste(sprintf('["%s","%s"]', pairs$a, pairs$b), collapse = ","),
  paste(sprintf('"%s":[%s]', nb$geo, nb$v), collapse = ",")
)
writeLines(json_edges, file.path(out_dir, "weights_knn5.json"), useBytes = TRUE)
cat("weights_knn5.json :", file.info(file.path(out_dir, "weights_knn5.json"))$size, "octets | arêtes uniques :", nrow(pairs), "\n")

## 4. Clusters LISA (07_lisa_clusters.csv) --------------------------------------
l <- read_csv("../outputs/tables/07_lisa_clusters.csv", show_col_types = FALSE)
code <- c("High-High" = "HH", "Low-Low" = "LL", "High-Low" = "HL", "Low-High" = "LH", "Non significatif" = "NS")
l <- l %>% mutate(c = unname(code[cluster]))
vars <- unique(l$variable)
key_ln <- vars[grepl("^ln PIB", vars)]
key_gr <- vars[grepl("^Croissance", vars)]
mk <- function(v) {
  d <- l %>% filter(variable == v) %>% mutate(c = factor(c, levels = c("HH", "LL", "HL", "LH", "NS"))) %>% arrange(c, desc(abs(Ii)))
  vals <- vapply(seq_len(nrow(d)), function(i) {
    sprintf('{"c":"%s","Ii":%s,"p":%s}', d$c[i], num(round(d$Ii[i], 4)), num(signif(d$p_value[i], 3)))
  }, character(1))
  paste(sprintf('"%s":%s', d$geo, vals), collapse = ",")
}
json_lisa <- sprintf('{"lnGdp2021":{%s},"growthMean":{%s}}', mk(key_ln), mk(key_gr))
writeLines(json_lisa, file.path(out_dir, "lisa_clusters.json"), useBytes = TRUE)
cat("lisa_clusters.json :", file.info(file.path(out_dir, "lisa_clusters.json"))$size, "octets\n")
cat("Clés LISA :", key_ln, "|", key_gr, "\n")
