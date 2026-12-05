package com.startupsphere.capstone.dtos;

import com.startupsphere.capstone.entity.Startup;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

public class StartupDTO {
    private Long id;
    private String companyName;
    private String companyDescription;
    private String foundedDate;
    private String typeOfCompany;
    private String numberOfEmployees;
    private String phoneNumber;
    private String contactEmail;
    private String streetAddress;
    private String city;
    private String province;
    private String region;
    private String barangay;
    private String postalCode;
    private String industry;
    private String website;
    private String facebook;
    private String twitter;
    private String instagram;
    private String linkedIn;
    private Integer facebookFollowers = 0;
    private Integer facebookLikes = 0;
    private Integer instagramFollowers = 0;
    private Double locationLat;
    private Double locationLng;
    private String locationName;
    private String status;
    private Double revenue;
    private Double annualRevenue;
    private Double paidUpCapital;
    private Double amountOfGovernmentGrantsOrSubsidiesReceived;
    private String fundingStage;
    private Double totalStartupFundingReceived;
    private Integer numberOfFundingRounds;
    private Integer viewsCount;
    private Boolean emailVerified;
    private Boolean isDraft;
    private String role;
    private LocalDateTime createdAt;
    private LocalDateTime lastUpdated;

    private String activityStatus;
    private Boolean isArchived;
    private LocalDateTime lastInactivityEmailSent;
    private Long daysInactive;
    private Long daysUntilArchive;

    private String trlLevel;
    private String verifiedCredentials;
    private String hasSupports;
    private String supportProvider;
    private String supportProgram;

    private String websiteUrl;
    private LocalDateTime lastVerifiedAt;
    private String supportSubCategory;
    private String sectorFocus;
    private String districtBarangay;

    private List<StakeholderDTO> associatedStakeholders;

    // Constructors, getters, and setters
    public StartupDTO() {}

    public StartupDTO(Startup startup) {
        this(startup, true);
    }

    public StartupDTO(Startup startup, boolean includeStakeholders) {
        this.id = startup.getId();
        this.companyName = startup.getCompanyName();
        this.companyDescription = startup.getCompanyDescription();
        this.foundedDate = startup.getFoundedDate();
        this.typeOfCompany = startup.getTypeOfCompany();
        this.numberOfEmployees = startup.getNumberOfEmployees();
        this.phoneNumber = startup.getPhoneNumber();
        this.contactEmail = startup.getContactEmail();
        this.streetAddress = startup.getStreetAddress();
        this.city = startup.getCity();
        this.province = startup.getProvince();
        this.region = startup.getRegion();
        this.barangay = startup.getBarangay();
        this.postalCode = startup.getPostalCode();
        this.industry = startup.getIndustry();
        this.website = startup.getWebsite();
        this.facebook = startup.getFacebook();
        this.twitter = startup.getTwitter();
        this.instagram = startup.getInstagram();
        this.linkedIn = startup.getLinkedIn();
        this.facebookFollowers = startup.getFacebookFollowers();
        this.facebookLikes = startup.getFacebookLikes();
        this.instagramFollowers = startup.getInstagramFollowers();
        this.locationLat = startup.getLocationLat();
        this.locationLng = startup.getLocationLng();
        this.locationName = startup.getLocationName();
        this.status = startup.getStatus();
        this.revenue = startup.getRevenue();
        this.annualRevenue = startup.getAnnualRevenue();
        this.paidUpCapital = startup.getPaidUpCapital();
        this.amountOfGovernmentGrantsOrSubsidiesReceived = startup.getAmountOfGovernmentGrantsOrSubsidiesReceived();
        this.fundingStage = startup.getFundingStage();
        this.totalStartupFundingReceived = startup.getTotalStartupFundingReceived();
        this.numberOfFundingRounds = startup.getNumberOfFundingRounds();
        this.viewsCount = startup.getViewsCount();
        this.emailVerified = startup.getEmailVerified();
        this.isDraft = startup.getIsDraft();
        this.role = startup.getRole();
        this.trlLevel = startup.getTrlLevel();
        this.verifiedCredentials = startup.getVerifiedCredentials();
        this.hasSupports = startup.getHasSupports();
        this.supportProvider = startup.getSupportProvider();
        this.supportProgram = startup.getSupportProgram();
        this.websiteUrl = startup.getWebsiteUrl();
        this.lastVerifiedAt = startup.getLastVerifiedAt();
        this.supportSubCategory = startup.getSupportSubCategory();
        this.sectorFocus = startup.getSectorFocus();
        this.districtBarangay = startup.getDistrictBarangay();
        this.createdAt = startup.getCreatedAt();
        this.lastUpdated = startup.getLastUpdated();
        this.activityStatus = startup.getActivityStatus();
        this.isArchived = startup.getIsArchived();
        this.lastInactivityEmailSent = startup.getLastInactivityEmailSent();
        this.daysInactive = startup.getDaysSinceLastUpdate();
        this.daysUntilArchive = Math.max(0, 97 - this.daysInactive);
        if (includeStakeholders) {
            this.associatedStakeholders = startup.getStartupStakeholders().stream()
                    .map(ss -> new StakeholderDTO(ss.getStakeholder()))
                    .collect(Collectors.toList());
        }
    }

    // Generate getters and setters for all fields

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCompanyName() {
        return companyName;
    }

    public void setCompanyName(String companyName) {
        this.companyName = companyName;
    }

    public String getCompanyDescription() {
        return companyDescription;
    }

    public void setCompanyDescription(String companyDescription) {
        this.companyDescription = companyDescription;
    }

    public String getFoundedDate() {
        return foundedDate;
    }

    public void setFoundedDate(String foundedDate) {
        this.foundedDate = foundedDate;
    }

    public String getTypeOfCompany() {
        return typeOfCompany;
    }

    public void setTypeOfCompany(String typeOfCompany) {
        this.typeOfCompany = typeOfCompany;
    }

    public String getNumberOfEmployees() {
        return numberOfEmployees;
    }

    public void setNumberOfEmployees(String numberOfEmployees) {
        this.numberOfEmployees = numberOfEmployees;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getContactEmail() {
        return contactEmail;
    }

    public void setContactEmail(String contactEmail) {
        this.contactEmail = contactEmail;
    }

    public String getStreetAddress() {
        return streetAddress;
    }

    public void setStreetAddress(String streetAddress) {
        this.streetAddress = streetAddress;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getProvince() {
        return province;
    }

    public void setProvince(String province) {
        this.province = province;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getBarangay() {
        return barangay;
    }

    public void setBarangay(String barangay) {
        this.barangay = barangay;
    }

    public String getPostalCode() {
        return postalCode;
    }

    public void setPostalCode(String postalCode) {
        this.postalCode = postalCode;
    }

    public String getIndustry() {
        return industry;
    }

    public void setIndustry(String industry) {
        this.industry = industry;
    }

    public String getWebsite() {
        return website;
    }

    public void setWebsite(String website) {
        this.website = website;
    }

    public String getFacebook() {
        return facebook;
    }

    public void setFacebook(String facebook) {
        this.facebook = facebook;
    }

    public String getTwitter() {
        return twitter;
    }

    public void setTwitter(String twitter) {
        this.twitter = twitter;
    }

    public String getInstagram() {
        return instagram;
    }

    public void setInstagram(String instagram) {
        this.instagram = instagram;
    }

    public Integer getFacebookFollowers() {
        return facebookFollowers != null ? facebookFollowers : 0;
    }

    public void setFacebookFollowers(Integer facebookFollowers) {
        this.facebookFollowers = facebookFollowers;
    }

    public Integer getFacebookLikes() {
        return facebookLikes != null ? facebookLikes : 0;
    }

    public void setFacebookLikes(Integer facebookLikes) {
        this.facebookLikes = facebookLikes;
    }

    public Integer getInstagramFollowers() {
        return instagramFollowers != null ? instagramFollowers : 0;
    }

    public void setInstagramFollowers(Integer instagramFollowers) {
        this.instagramFollowers = instagramFollowers;
    }

    public String getLinkedIn() {
        return linkedIn;
    }

    public void setLinkedIn(String linkedIn) {
        this.linkedIn = linkedIn;
    }

    public Double getLocationLat() {
        return locationLat;
    }

    public void setLocationLat(Double locationLat) {
        this.locationLat = locationLat;
    }

    public Double getLocationLng() {
        return locationLng;
    }

    public void setLocationLng(Double locationLng) {
        this.locationLng = locationLng;
    }

    public String getLocationName() {
        return locationName;
    }

    public void setLocationName(String locationName) {
        this.locationName = locationName;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Double getRevenue() {
        return revenue;
    }

    public void setRevenue(Double revenue) {
        this.revenue = revenue;
    }

    public Double getAnnualRevenue() {
        return annualRevenue;
    }

    public void setAnnualRevenue(Double annualRevenue) {
        this.annualRevenue = annualRevenue;
    }

    public Double getPaidUpCapital() {
        return paidUpCapital;
    }

    public void setPaidUpCapital(Double paidUpCapital) {
        this.paidUpCapital = paidUpCapital;
    }

    public Double getAmountOfGovernmentGrantsOrSubsidiesReceived() {
        return amountOfGovernmentGrantsOrSubsidiesReceived;
    }

    public void setAmountOfGovernmentGrantsOrSubsidiesReceived(Double amountOfGovernmentGrantsOrSubsidiesReceived) {
        this.amountOfGovernmentGrantsOrSubsidiesReceived = amountOfGovernmentGrantsOrSubsidiesReceived;
    }

    public String getFundingStage() {
        return fundingStage;
    }

    public void setFundingStage(String fundingStage) {
        this.fundingStage = fundingStage;
    }

    public Double getTotalStartupFundingReceived() {
        return totalStartupFundingReceived;
    }

    public void setTotalStartupFundingReceived(Double totalStartupFundingReceived) {
        this.totalStartupFundingReceived = totalStartupFundingReceived;
    }

    public Integer getNumberOfFundingRounds() {
        return numberOfFundingRounds;
    }

    public void setNumberOfFundingRounds(Integer numberOfFundingRounds) {
        this.numberOfFundingRounds = numberOfFundingRounds;
    }

    public Integer getViewsCount() {
        return viewsCount;
    }

    public void setViewsCount(Integer viewsCount) {
        this.viewsCount = viewsCount;
    }

    public Boolean getEmailVerified() {
        return emailVerified;
    }

    public void setEmailVerified(Boolean emailVerified) {
        this.emailVerified = emailVerified;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(LocalDateTime lastUpdated) {
        this.lastUpdated = lastUpdated;
    }

    public List<StakeholderDTO> getAssociatedStakeholders() {
        return associatedStakeholders;
    }

    public void setAssociatedStakeholders(List<StakeholderDTO> associatedStakeholders) {
        this.associatedStakeholders = associatedStakeholders;
    }

    public Boolean getIsDraft() {
        return isDraft;
    }

    public void setIsDraft(Boolean isDraft) {
        this.isDraft = isDraft;
    }

    public String getActivityStatus() {
        return activityStatus;
    }

    public void setActivityStatus(String activityStatus) {
        this.activityStatus = activityStatus;
    }

    public Boolean getIsArchived() {
        return isArchived;
    }

    public void setIsArchived(Boolean isArchived) {
        this.isArchived = isArchived;
    }

    public LocalDateTime getLastInactivityEmailSent() {
        return lastInactivityEmailSent;
    }

    public void setLastInactivityEmailSent(LocalDateTime lastInactivityEmailSent) {
        this.lastInactivityEmailSent = lastInactivityEmailSent;
    }

    public Long getDaysInactive() {
        return daysInactive;
    }

    public void setDaysInactive(Long daysInactive) {
        this.daysInactive = daysInactive;
    }

    public Long getDaysUntilArchive() {
        return daysUntilArchive;
    }

    public void setDaysUntilArchive(Long daysUntilArchive) {
        this.daysUntilArchive = daysUntilArchive;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getTrlLevel() {
        return trlLevel;
    }

    public void setTrlLevel(String trlLevel) {
        this.trlLevel = trlLevel;
    }

    public String getVerifiedCredentials() {
        return verifiedCredentials;
    }

    public void setVerifiedCredentials(String verifiedCredentials) {
        this.verifiedCredentials = verifiedCredentials;
    }

    public String getHasSupports() {
        return hasSupports;
    }

    public void setHasSupports(String hasSupports) {
        this.hasSupports = hasSupports;
    }

    public String getWebsiteUrl() {
        return websiteUrl;
    }

    public void setWebsiteUrl(String websiteUrl) {
        this.websiteUrl = websiteUrl;
    }

    public LocalDateTime getLastVerifiedAt() {
        return lastVerifiedAt;
    }

    public void setLastVerifiedAt(LocalDateTime lastVerifiedAt) {
        this.lastVerifiedAt = lastVerifiedAt;
    }

    public String getSupportSubCategory() {
        return supportSubCategory;
    }

    public void setSupportSubCategory(String supportSubCategory) {
        this.supportSubCategory = supportSubCategory;
    }

    public String getSectorFocus() {
        return sectorFocus;
    }

    public void setSectorFocus(String sectorFocus) {
        this.sectorFocus = sectorFocus;
    }

    public String getDistrictBarangay() {
        return districtBarangay;
    }

    public void setDistrictBarangay(String districtBarangay) {
        this.districtBarangay = districtBarangay;
    }

    public String getSupportProvider() {
        return supportProvider;
    }

    public void setSupportProvider(String supportProvider) {
        this.supportProvider = supportProvider;
    }

    public String getSupportProgram() {
        return supportProgram;
    }

    public void setSupportProgram(String supportProgram) {
        this.supportProgram = supportProgram;
    }
}