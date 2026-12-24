suppressPackageStartupMessages({ library(sf); library(readr); library(dplyr) })
cat("sf version", as.character(packageVersion("sf")), "\n")
x <- readRDS("../data/processed/nuts2_sf.rds")
cat("CRS:", st_crs(x)$input, "\n"); print(st_bbox(x))
p <- read_csv("../data/processed/panel_2001_2021.csv", show_col_types = FALSE)
cat("panel rows", nrow(p), "geos", n_distinct(p$geo), "years", paste(range(p$year), collapse = "-"), "\n")
cat("geo in sf not panel:", length(setdiff(x$NUTS_ID, p$geo)), "; panel not sf:", length(setdiff(p$geo, x$NUTS_ID)), "\n")
cat("g NAs:", sum(is.na(p$g)), "gdp NAs:", sum(is.na(p$gdp_pc)), "lny0 NAs:", sum(is.na(p$lny0)), "\n")
print(summary(p$gdp_pc)); print(summary(p$g))
e <- read_csv("../data/processed/weights_knn5_edges.csv", show_col_types = FALSE)
cat("edges", nrow(e), "unique pairs", nrow(distinct(e, pmin(geo, voisin), pmax(geo, voisin))), "geos", n_distinct(e$geo), "\n"); print(table(table(e$geo)))
cat("edges endpoints not in sf:", length(setdiff(union(e$geo, e$voisin), x$NUTS_ID)), "\n")
l <- read_csv("../outputs/tables/07_lisa_clusters.csv", show_col_types = FALSE)
cat("lisa rows", nrow(l), "\n"); print(table(l$variable, useNA = "ifany")); print(table(l$cluster, l$variable, useNA = "ifany"))
cat("lisa geos not in sf:", length(setdiff(l$geo, x$NUTS_ID)), "\n")
print(head(x$NUTS_NAME, 5)); cat("countries:", paste(sort(unique(x$CNTR_CODE)), collapse = " "), "\n")
# Extreme regions in 2021 and 2001
p21 <- p %>% filter(year == 2021) %>% arrange(desc(gdp_pc))
print(as.data.frame(p21 %>% slice(c(1:5, (n() - 4):n())) %>% select(geo, gdp_pc, lny0, g)))
# top growth mean over 2001-2021 and top/bottom 2021 gdp
gm <- p %>% filter(year >= 2001) %>% group_by(geo) %>% summarise(gm = mean(g), gdp21 = gdp_pc[year == 2021], gdp01 = gdp_pc[year == 2001], lny0_21 = lny0[year == 2021], .groups = "drop") %>% arrange(desc(gm))
print(as.data.frame(gm %>% slice(c(1:8, (n() - 5):n()))))
# neighbors of Luxembourg and of a HH region
print(as.data.frame(e %>% filter(geo %in% c("LU00", "IE06", "PL91", "FR10", "DE30"))))
cat("geometry size:", object.size(x), "bytes\n")
# proportion of lisa clusters per variable
print(l %>% group_by(variable, cluster) %>% summarise(n = n(), .groups = "drop") %>% tidyr::pivot_wider(names_from = cluster, values_from = n))
# names + codes for lisa HH top
if (TRUE) {
  l1 <- l %>% filter(variable == "ln PIB/hab., 2021") %>% left_join(st_drop_geometry(x), by = c("geo" = "NUTS_ID"))
  print(as.data.frame(l1 %>% filter(cluster == "High-High") %>% arrange(desc(Ii)) %>% slice(1:12) %>% select(geo, NUTS_NAME, Ii, p_value, cluster)))
  print(as.data.frame(l1 %>% filter(cluster == "High-Low" | cluster == "Low-High") %>% arrange(p_value) %>% select(geo, NUTS_NAME, Ii, p_value, cluster)))
}
