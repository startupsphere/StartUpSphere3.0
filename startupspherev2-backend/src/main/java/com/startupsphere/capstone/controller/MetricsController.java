package com.startupsphere.capstone.controller;

import com.startupsphere.capstone.entity.Stakeholder;
import com.startupsphere.capstone.entity.Startup;
import com.startupsphere.capstone.repository.StakeholderRepository;
import com.startupsphere.capstone.repository.StartupRepository;
import com.startupsphere.capstone.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/metrics")
public class MetricsController {

    private static final double UNDERSERVED_RATIO_THRESHOLD = 2.0;

    @Autowired
    private StartupRepository startupRepository;

    @Autowired
    private StakeholderRepository stakeholderRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboardMetrics() {
        long totalStartups = startupRepository.count();
        long totalStakeholders = stakeholderRepository.count();
        long totalSupport = userRepository.countByRole("ROLE_SUPPORT");
        long totalHei = userRepository.countByRole("ROLE_HEI");
        long totalGov = userRepository.countByRole("ROLE_GOVERNMENT");
        long totalResearch = userRepository.countByRole("ROLE_RESEARCH");
        long totalSme = userRepository.countByRole("ROLE_SME");

        long totalSupportEntities = Math.max(totalStakeholders, totalSupport + totalHei + totalGov + totalResearch);

        double idi = totalStartups + totalSme;
        double si = totalSupportEntities;

        double ebs = 0;
        if (totalSupportEntities > 0) {
            ebs = Math.round(((double) totalStartups / totalSupportEntities) * 100.0) / 100.0;
        }

        double egs = 0;
        if (totalStartups > 0) {
            egs = Math.round(((double) totalSupportEntities / totalStartups) * 100.0) / 100.0;
        }

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("idi", idi);
        metrics.put("si", si);
        metrics.put("ebs", ebs);
        metrics.put("egs", egs);
        metrics.put("totalStartups", totalStartups);
        metrics.put("totalStakeholders", totalStakeholders);
        metrics.put("totalSmes", totalSme);
        metrics.put("totalSupport", totalSupport);
        metrics.put("totalHei", totalHei);
        metrics.put("totalGov", totalGov);
        metrics.put("totalResearch", totalResearch);
        metrics.put("totalSupportEntities", totalSupportEntities);

        return ResponseEntity.ok(metrics);
    }

    /**
     * GO 2 & GO 3: Active startup counts and support organization counts grouped by Cebu City district/barangay.
     */
    @GetMapping("/district-counts")
    public ResponseEntity<List<Map<String, Object>>> getDistrictCounts() {
        List<Startup> activeStartups = getActiveStartups();
        List<Stakeholder> allSupport = stakeholderRepository.findAll();
        return ResponseEntity.ok(buildDistrictAggregations(activeStartups, allSupport, allSupport));
    }

    /**
     * GO 3: Spatial Gap Analysis Engine with Startup-to-Support ratio (> 2:1 underserved rule),
     * Haversine top-3 nearest support offices/funding programs per zone, plain-language summary,
     * and explicit filter-sync metadata.
     */
    @GetMapping("/spatial-gap")
    public ResponseEntity<Map<String, Object>> getSpatialGapAnalysis(
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String supportSubCategory,
            @RequestParam(required = false) String sectorFocus,
            @RequestParam(required = false) String industry,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng) {

        List<Startup> allActiveStartups = getActiveStartups();
        List<Stakeholder> allSupportOrgs = stakeholderRepository.findAll();

        boolean hasDistrictFilter = isMeaningfulFilter(district);
        boolean hasSupportFilter = isMeaningfulFilter(supportSubCategory);
        boolean hasSectorFilter = isMeaningfulFilter(sectorFocus);
        boolean hasIndustryFilter = isMeaningfulFilter(industry);
        boolean isFiltered = hasDistrictFilter || hasSupportFilter || hasSectorFilter || hasIndustryFilter;

        // Filter startups
        List<Startup> filteredStartups = allActiveStartups.stream()
                .filter(s -> !hasDistrictFilter || normalizeDistrict(s).equalsIgnoreCase(district.trim()))
                .filter(s -> !hasIndustryFilter || (s.getIndustry() != null && s.getIndustry().toLowerCase().contains(industry.trim().toLowerCase())))
                .filter(s -> !hasSectorFilter || matchesSectorFocus(s.getSectorFocus(), s.getIndustry(), sectorFocus))
                .collect(Collectors.toList());

        // Filter support organizations
        List<Stakeholder> filteredSupport = allSupportOrgs.stream()
                .filter(st -> !hasDistrictFilter || normalizeDistrict(st).equalsIgnoreCase(district.trim()))
                .filter(st -> !hasSupportFilter || matchesSupportSubCategory(st.getSupportSubCategory(), supportSubCategory))
                .filter(st -> !hasSectorFilter || matchesSectorFocus(st.getSectorFocus(), st.getName(), sectorFocus))
                .collect(Collectors.toList());

        // Support pool used for nearest-office recommendations (keeps support/sector filters, ignores district filter so underserved districts still get nearest offices!)
        List<Stakeholder> recommendationPool = allSupportOrgs.stream()
                .filter(st -> !hasSupportFilter || matchesSupportSubCategory(st.getSupportSubCategory(), supportSubCategory))
                .filter(st -> !hasSectorFilter || matchesSectorFocus(st.getSectorFocus(), st.getName(), sectorFocus))
                .collect(Collectors.toList());
        if (recommendationPool.isEmpty()) {
            recommendationPool = allSupportOrgs;
        }

        List<Map<String, Object>> zones = buildDistrictAggregations(filteredStartups, filteredSupport, recommendationPool);

        long underservedCount = zones.stream().filter(z -> Boolean.TRUE.equals(z.get("isUnderserved"))).count();
        long balancedCount = zones.size() - underservedCount;

        int totalMatchedStartups = filteredStartups.size();
        int totalMatchedSupport = filteredSupport.size();
        double overallRatio = totalMatchedSupport > 0
                ? Math.round(((double) totalMatchedStartups / totalMatchedSupport) * 100.0) / 100.0
                : (totalMatchedStartups > 0 ? totalMatchedStartups : 0.0);

        String ecosystemSummary = String.format(
                "Analyzed %d zone(s): %d underserved (> 2:1 startup-to-support ratio) and %d balanced. Overall ratio is %.2f:1 across %d active startup(s) and %d support organization(s).",
                zones.size(), underservedCount, balancedCount, overallRatio, totalMatchedStartups, totalMatchedSupport
        );

        // Filter-sync metadata
        Map<String, Object> activeFilters = new LinkedHashMap<>();
        activeFilters.put("district", hasDistrictFilter ? district.trim() : "All");
        activeFilters.put("supportSubCategory", hasSupportFilter ? supportSubCategory.trim() : "All");
        activeFilters.put("sectorFocus", hasSectorFilter ? sectorFocus.trim() : "All");
        activeFilters.put("industry", hasIndustryFilter ? industry.trim() : "All");

        Map<String, Object> filterSync = new LinkedHashMap<>();
        filterSync.put("isFiltered", isFiltered);
        filterSync.put("scopeLabel", isFiltered ? "Filtered Subset" : "Entire Dataset");
        filterSync.put("activeFilters", activeFilters);
        filterSync.put("matchedStartups", totalMatchedStartups);
        filterSync.put("totalStartupsInEcosystem", allActiveStartups.size());
        filterSync.put("matchedSupportOrgs", totalMatchedSupport);
        filterSync.put("totalSupportOrgsInEcosystem", allSupportOrgs.size());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("underservedThreshold", UNDERSERVED_RATIO_THRESHOLD);
        response.put("thresholdRule", "Zones with a Startup-to-Support ratio greater than 2:1 (or active startups with 0 support offices) are flagged as Underserved.");
        response.put("overallRatio", overallRatio);
        response.put("underservedZoneCount", underservedCount);
        response.put("balancedZoneCount", balancedCount);
        response.put("ecosystemSummary", ecosystemSummary);
        response.put("filterSync", filterSync);
        response.put("zones", zones);

        // Optional point-based nearest 3 support offices when lat/lng is provided
        if (lat != null && lng != null) {
            response.put("nearestSupportForPoint", findTopNearestSupport(lat, lng, recommendationPool, 3));
        }

        return ResponseEntity.ok(response);
    }

    private List<Startup> getActiveStartups() {
        return startupRepository.findAll().stream()
                .filter(s -> !Boolean.TRUE.equals(s.getIsDraft()))
                .filter(s -> !Boolean.TRUE.equals(s.getIsArchived()))
                .filter(s -> s.getStatus() == null || !"Rejected".equalsIgnoreCase(s.getStatus().trim()))
                .collect(Collectors.toList());
    }

    private List<Map<String, Object>> buildDistrictAggregations(
            List<Startup> startups,
            List<Stakeholder> supportOrgs,
            List<Stakeholder> recommendationPool) {

        Map<String, List<Startup>> startupsByDistrict = new LinkedHashMap<>();
        Map<String, List<Stakeholder>> supportByDistrict = new LinkedHashMap<>();

        for (Startup s : startups) {
            String d = normalizeDistrict(s);
            startupsByDistrict.computeIfAbsent(d, k -> new ArrayList<>()).add(s);
        }
        for (Stakeholder st : supportOrgs) {
            String d = normalizeDistrict(st);
            supportByDistrict.computeIfAbsent(d, k -> new ArrayList<>()).add(st);
        }

        Set<String> allDistricts = new LinkedHashSet<>();
        allDistricts.addAll(startupsByDistrict.keySet());
        allDistricts.addAll(supportByDistrict.keySet());

        List<Map<String, Object>> zones = new ArrayList<>();
        for (String dist : allDistricts) {
            List<Startup> dStartups = startupsByDistrict.getOrDefault(dist, Collections.emptyList());
            List<Stakeholder> dSupport = supportByDistrict.getOrDefault(dist, Collections.emptyList());

            int startupCount = dStartups.size();
            int supportCount = dSupport.size();

            double ratio = supportCount > 0
                    ? Math.round(((double) startupCount / supportCount) * 100.0) / 100.0
                    : (startupCount > 0 ? (double) startupCount : 0.0);

            boolean isUnderserved = (supportCount == 0 && startupCount > 0) || (ratio > UNDERSERVED_RATIO_THRESHOLD);
            String statusLabel = isUnderserved
                    ? "Underserved"
                    : (startupCount == 0 && supportCount > 0 ? "Support-Rich" : "Balanced");

            // Compute zone centroid
            double[] centroid = computeCentroid(dStartups, dSupport, dist);
            List<Map<String, Object>> nearestSupport = findTopNearestSupport(centroid[0], centroid[1], recommendationPool, 3);

            String nearestText = nearestSupport.isEmpty()
                    ? "No registered support offices nearby yet."
                    : nearestSupport.stream()
                        .map(ns -> ns.get("name") + " (" + ns.get("distanceKm") + " km)")
                        .collect(Collectors.joining(", "));

            String plainSummary;
            if (isUnderserved) {
                plainSummary = String.format(
                        "%s has %d active startup(s) and %d support office(s) (%.2f:1 ratio — Underserved, exceeds 2:1 threshold). Nearest support: %s.",
                        dist, startupCount, supportCount, ratio, nearestText
                );
            } else if (startupCount == 0 && supportCount > 0) {
                plainSummary = String.format(
                        "%s currently hosts %d support organization(s) with 0 registered startups (Support-Rich hub). Key offices: %s.",
                        dist, supportCount, nearestText
                );
            } else {
                plainSummary = String.format(
                        "%s has %d active startup(s) and %d support office(s) (%.2f:1 ratio — Balanced within the 2:1 benchmark). Nearest support: %s.",
                        dist, startupCount, supportCount, ratio, nearestText
                );
            }

            Map<String, Object> zone = new LinkedHashMap<>();
            zone.put("district", dist);
            zone.put("startupCount", startupCount);
            zone.put("supportCount", supportCount);
            zone.put("totalCount", startupCount + supportCount);
            zone.put("ratio", ratio);
            zone.put("ratioLabel", supportCount > 0 ? String.format("%.2f:1", ratio) : (startupCount > 0 ? startupCount + ":0" : "0:0"));
            zone.put("isUnderserved", isUnderserved);
            zone.put("status", statusLabel);
            zone.put("centroidLat", centroid[0]);
            zone.put("centroidLng", centroid[1]);
            zone.put("nearestSupport", nearestSupport);
            zone.put("summary", plainSummary);
            zones.add(zone);
        }

        // Sort: Underserved first, then highest startup count
        zones.sort((a, b) -> {
            boolean ua = Boolean.TRUE.equals(a.get("isUnderserved"));
            boolean ub = Boolean.TRUE.equals(b.get("isUnderserved"));
            if (ua != ub) return ua ? -1 : 1;
            return Integer.compare((Integer) b.get("totalCount"), (Integer) a.get("totalCount"));
        });

        return zones;
    }

    private List<Map<String, Object>> findTopNearestSupport(double lat, double lng, List<Stakeholder> pool, int limit) {
        return pool.stream()
                .filter(st -> st.getLocationLat() != null && st.getLocationLng() != null)
                .map(st -> {
                    double distKm = haversineKm(lat, lng, st.getLocationLat(), st.getLocationLng());
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", st.getId());
                    m.put("name", st.getName());
                    m.put("supportSubCategory", st.getSupportSubCategory() != null ? st.getSupportSubCategory() : "Support Organization");
                    m.put("sectorFocus", st.getSectorFocus() != null ? st.getSectorFocus() : "Multi-Sector");
                    m.put("districtBarangay", normalizeDistrict(st));
                    m.put("street", st.getStreet() != null ? st.getStreet() : st.getLocationName());
                    m.put("email", st.getEmail());
                    m.put("phoneNumber", st.getPhoneNumber());
                    m.put("websiteUrl", st.getWebsiteUrl());
                    m.put("lastVerifiedAt", st.getLastVerifiedAt());
                    m.put("locationLat", st.getLocationLat());
                    m.put("locationLng", st.getLocationLng());
                    m.put("distanceKm", Math.round(distKm * 100.0) / 100.0);
                    return m;
                })
                .sorted(Comparator.comparingDouble(m -> (Double) m.get("distanceKm")))
                .limit(limit)
                .collect(Collectors.toList());
    }

    private double[] computeCentroid(List<Startup> startups, List<Stakeholder> supportOrgs, String district) {
        double sumLat = 0;
        double sumLng = 0;
        int count = 0;
        for (Startup s : startups) {
            if (s.getLocationLat() != null && s.getLocationLng() != null) {
                sumLat += s.getLocationLat();
                sumLng += s.getLocationLng();
                count++;
            }
        }
        for (Stakeholder st : supportOrgs) {
            if (st.getLocationLat() != null && st.getLocationLng() != null) {
                sumLat += st.getLocationLat();
                sumLng += st.getLocationLng();
                count++;
            }
        }
        if (count > 0) {
            return new double[] { Math.round((sumLat / count) * 10000.0) / 10000.0, Math.round((sumLng / count) * 10000.0) / 10000.0 };
        }
        // Fallback to Cebu City center
        return new double[] { 10.3157, 123.8854 };
    }

    private double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private String normalizeDistrict(Startup s) {
        return inferCebuDistrict(s.getDistrictBarangay(), s.getBarangay(), s.getLocationName(), s.getCity());
    }

    private String normalizeDistrict(Stakeholder st) {
        return inferCebuDistrict(st.getDistrictBarangay(), st.getBarangay(), st.getLocationName(), st.getCity());
    }

    private String inferCebuDistrict(String districtBarangay, String barangay, String locationName, String city) {
        String primary = firstNonEmpty(districtBarangay, barangay);
        String combined = (primary + " " + (locationName != null ? locationName : "")).toLowerCase();

        if (combined.contains("it park") || combined.contains("lahug") || combined.contains("apas")) return "Lahug";
        if (combined.contains("mabolo") || combined.contains("crossroads")) return "Mabolo";
        if (combined.contains("fuente") || combined.contains("capitol") || combined.contains("ramos")) return "Fuente / Capitol Site";
        if (combined.contains("business park") || combined.contains("ayala") || combined.contains("luz")) return "Cebu Business Park";
        if (combined.contains("downtown") || combined.contains("colon") || combined.contains("osmena") || combined.contains("osmeña") || combined.contains("bacalso")) return "Downtown Cebu";
        if (combined.contains("banilad")) return "Banilad";
        if (combined.contains("talamban") || combined.contains("nasipit")) return "Talamban";
        if (combined.contains("pardo") || combined.contains("bulacao")) return "Pardo";
        if (combined.contains("banawa") || combined.contains("guadalupe")) return "Guadalupe / Banawa";

        if (!primary.isEmpty()) return primary;
        if (city != null && !city.trim().isEmpty()) return city.trim();
        return "Cebu City (General)";
    }

    private String firstNonEmpty(String a, String b) {
        if (a != null && !a.trim().isEmpty()) return a.trim();
        if (b != null && !b.trim().isEmpty()) return b.trim();
        return "";
    }

    private boolean isMeaningfulFilter(String val) {
        return val != null && !val.trim().isEmpty() && !"all".equalsIgnoreCase(val.trim());
    }

    private boolean matchesSupportSubCategory(String actual, String filter) {
        if (actual == null) return false;
        return actual.toLowerCase().contains(filter.trim().toLowerCase());
    }

    private boolean matchesSectorFocus(String actual, String fallbackText, String filter) {
        String f = filter.trim().toLowerCase();
        if (actual != null && actual.toLowerCase().contains(f)) return true;
        if (fallbackText != null && fallbackText.toLowerCase().contains(f)) return true;
        return false;
    }
}
