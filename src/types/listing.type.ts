export type ListingStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "RESERVED"
  | "RENTED"
  | "RENTED_EXTERNALLY"
  | "EXPIRED"
  | "REJECTED"
  | "HIDDEN"
  | "VIOLATION";

export type ListingSubmissionAction = "SAVE_DRAFT" | "SUBMIT_FOR_REVIEW";

export type ListingCategory =
  | "APARTMENT"
  | "HOUSE"
  | "OFFICE"
  | "COMMERCIAL_SPACE"
  | "ROOM";

export type ListingSubtype =
  | "APARTMENT_STANDARD"
  | "APARTMENT_STUDIO"
  | "APARTMENT_DUPLEX"
  | "APARTMENT_PENTHOUSE"
  | "APARTMENT_OFFICETEL"
  | "APARTMENT_OTHER"
  | "HOUSE_TOWNHOUSE"
  | "HOUSE_ALLEY"
  | "HOUSE_VILLA"
  | "HOUSE_GRADE_4"
  | "HOUSE_OTHER"
  | "OFFICE_TRADITIONAL"
  | "OFFICE_SERVICED"
  | "OFFICE_COWORKING"
  | "OFFICE_SHARED"
  | "OFFICE_OTHER"
  | "COMMERCIAL_STORE"
  | "COMMERCIAL_KIOSK"
  | "COMMERCIAL_SHOWROOM"
  | "COMMERCIAL_SHOPHOUSE"
  | "COMMERCIAL_MALL"
  | "COMMERCIAL_OTHER"
  | "ROOM_BOARDING"
  | "ROOM_IN_HOUSE"
  | "ROOM_SERVICED_APARTMENT"
  | "ROOM_DORMITORY"
  | "ROOM_OTHER";

export type RentalMode = "WHOLE_UNIT" | "PARTIAL";

export type FurnishingStatus =
  | "UNFURNISHED"
  | "BASIC"
  | "PARTIALLY_FURNISHED"
  | "FULLY_FURNISHED"
  | "LUXURY";

export type HandoverCondition =
  | "BRAND_NEW"
  | "GOOD"
  | "NORMAL"
  | "USED_ACCEPTABLE"
  | "MINOR_DAMAGE";

export type OfficeHandoverStatus = "RAW" | "BASIC" | "FULL";

export type CommercialHandoverStatus = "RAW" | "BASIC" | "FINISHED";

/** Một dòng của bảng trang thiết bị bàn giao gửi lên khi upsert. */
export type ListingFurnishingRequest = {
  itemCode?: string | null;
  assetName: string;
  quantity: number;
  handoverCondition: HandoverCondition;
  conditionNote?: string | null;
};

/** Một dòng bảng trang thiết bị đọc về, đã đánh STT sẵn cho hợp đồng. */
export type ListingFurnishingResponse = {
  index: number;
  itemCode?: string | null;
  assetName: string;
  quantity: number;
  handoverCondition: HandoverCondition;
  handoverConditionLabel: string;
  conditionNote?: string | null;
  conditionText: string;
};

export type PriceUnit =
  | "MONTH"
  | "M2_MONTH"
  | "ROOM_MONTH"
  | "PERSON_MONTH"
  | "SEAT_MONTH";

export type DepositType = "NONE" | "FIXED_AMOUNT" | "MONTH_COUNT";

export type PaymentCycle = "MONTHLY";

export type ListingMediaType = "IMAGE" | "VIDEO";

export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export type ViewingSlot = "MORNING" | "AFTERNOON" | "EVENING";

export type ChargeType =
  | "ELECTRICITY"
  | "WATER"
  | "MANAGEMENT"
  | "INTERNET"
  | "SERVICE_OR_GARBAGE"
  | "MOTORBIKE_PARKING"
  | "CAR_PARKING"
  | "OVERTIME_AIR_CONDITIONING"
  | "OTHER";

export type BillingMethod =
  | "PER_KWH"
  | "STATE_WATER_RATE"
  | "PER_M3"
  | "PER_PERSON_MONTH"
  | "PER_MONTH"
  | "PER_M2_MONTH"
  | "PER_VEHICLE_MONTH"
  | "PER_HOUR"
  | "FREE"
  | "INCLUDED"
  | "NOT_APPLICABLE"
  | "NEGOTIABLE"
  | "CUSTOM";

export type PositionType =
  | "GROUND_FLOOR"
  | "UPPER_FLOOR"
  | "SHOPPING_MALL"
  | "OTHER";

export type ParkingType = "NONE" | "MOTORBIKE" | "CAR" | "MOTORBIKE_AND_CAR";

export type RestroomType = "PRIVATE" | "SHARED";

export type KitchenType = "PRIVATE" | "SHARED" | "NONE";

export type AccessType = "PRIVATE" | "SHARED";

export type AccessHoursType = "FLEXIBLE" | "CURFEW";

export type MeterType = "PRIVATE" | "SHARED";

export type ParkingPolicy = "NONE" | "FREE" | "PAID";

export type OperatingMode = "ALWAYS_OPEN" | "CUSTOM_SCHEDULE";

export type ListingStatusActorType = "USER" | "ADMIN" | "SYSTEM";

export type OfficeOperatingHourRequest = {
  dayOfWeek: DayOfWeek;
  openTime: string;
  closeTime: string;
};

export type ApartmentDetailRequest = {
  projectName: string;
  buildingBlock?: string | null;
  unitCode?: string | null;
  floorNumber: number;
  buildingTotalFloors?: number | null;
  bedroomCount: number;
  bathroomCount: number;
  livingRoomCount?: number | null;
  kitchenCount?: number | null;
  furnishingStatus: FurnishingStatus;
  mainDoorDirection?: string | null;
  balconyDirection?: string | null;
  viewDescription?: string | null;
  maxOccupants?: number | null;
  legalStatus?: string | null;
};

export type HouseDetailRequest = {
  landAreaM2?: number | null;
  frontageWidthM?: number | null;
  lengthM?: number | null;
  accessRoadWidthM?: number | null;
  frontageCount?: number | null;
  totalFloors: number;
  bedroomCount: number;
  bathroomCount: number;
  livingRoomCount?: number | null;
  kitchenCount?: number | null;
  hasRooftop?: boolean | null;
  hasGarage?: boolean | null;
  accessType?: string | null;
  maxOccupants?: number | null;
  maxVehicles?: number | null;
  furnishingStatus: FurnishingStatus;
  legalStatus?: string | null;
  rentalScopeDescription?: string | null;
  rentedFloorFrom?: number | null;
  rentedFloorTo?: number | null;
};

export type OfficeDetailRequest = {
  buildingName?: string | null;
  officeGrade?: string | null;
  floorNumber: number;
  handoverStatus: string;
  expectedSeats?: number | null;
  minimumDivisibleAreaM2?: number | null;
  restroomCount?: number | null;
  restroomType?: string | null;
  pantryType?: string | null;
  carParkingCapacity?: number | null;
  motorbikeParkingCapacity?: number | null;
  operatingMode?: OperatingMode | null;
  operatingHours?: OfficeOperatingHourRequest[] | null;
};

export type CommercialDetailRequest = {
  positionType: PositionType;
  frontageWidthM?: number | null;
  lengthM?: number | null;
  roadWidthM?: number | null;
  frontageCount?: number | null;
  rentedFloorCount?: number | null;
  hasMezzanine?: boolean | null;
  restroomCount?: number | null;
  accessType?: string | null;
  parkingType?: ParkingType | null;
  handoverStatus: string;
  hasThreePhasePower?: boolean | null;
  hasStandardFireSafety?: boolean | null;
  operatingHoursDescription?: string | null;
  restrictedBusinesses?: string | null;
  loadingAreaDescription?: string | null;
};

export type RoomDetailRequest = {
  roomCode?: string | null;
  floorNumber?: number | null;
  restroomType: RestroomType;
  kitchenType?: KitchenType | null;
  hasWindow?: boolean | null;
  balconyType?: "PRIVATE" | "SHARED" | "NONE" | null;
  hasMezzanine?: boolean | null;
  furnishingStatus: FurnishingStatus;
  accessType?: AccessType | null;
  accessHoursType?: AccessHoursType | null;
  electricMeterType?: MeterType | null;
  waterMeterType?: MeterType | null;
  maxOccupants: number;
  maxVehicles?: number | null;
  parkingPolicy?: ParkingPolicy | null;
};

export type ListingPricingRequest = {
  amount: number;
  currency?: string;
  unit: PriceUnit;
  negotiable: boolean;
  depositType: DepositType;
  depositAmount?: number | null;
  depositMonths?: number | null;
  paymentCycle: PaymentCycle;
  minimumLeaseMonths: number;
  managementFeeIncluded: boolean;
};

export type ListingChargeRequest = {
  chargeType: ChargeType;
  billingMethod: BillingMethod;
  amount?: number | null;
  currency?: string;
  unit?: string;
  includedInRent: boolean;
  customName?: string;
  description?: string;
  sortOrder: number;
};

export type ListingAddressRequest = { refId: string; addressNote?: string };

export type ListingAddressSourceRequest = {
  type: "SAVED" | "NEW";
  savedAddressId?: string | null;
  address?: ListingAddressRequest | null;
};

export type ListingMediaRequest = {
  storageObjectId: string;
  mediaType: ListingMediaType;
  sortOrder: number;
  cover: boolean;
};

export type CreateListingRequest = {
  id?: string | null;
  submissionAction: ListingSubmissionAction;
  title: string;
  description: string;
  category: ListingCategory;
  branchId?: string | null;
  availableFrom: string; // "YYYY-MM-DD"
  areaM2: number;
  pricing: ListingPricingRequest;
  apartmentDetail?: ApartmentDetailRequest | null;
  houseDetail?: HouseDetailRequest | null;
  officeDetail?: OfficeDetailRequest | null;
  commercialDetail?: CommercialDetailRequest | null;
  roomDetail?: RoomDetailRequest | null;
  amenityCodes?: string[];
  customAmenities?: string[];
  furnishings?: ListingFurnishingRequest[];
  charges?: ListingChargeRequest[];
  addressSource: ListingAddressSourceRequest;
  media: ListingMediaRequest[];
  viewingDays?: DayOfWeek[];
  viewingSlots?: ViewingSlot[];
};

export type AdminCreateListingRequest = {
  ownerId: string;
  listing: CreateListingRequest;
};

export type ChangeListingStatusRequest = {
  status: ListingStatus;
  reason?: string | null;
};

export type CreateListingResponse = {
  id: string;
  status: ListingStatus;
  title: string;
  submittedAt: string | null;
  publishedAt: string | null;
};

export type ListingOptionItemResponse = {
  code: string;
  name: string;
  sortOrder: number;
};

export type ListingMediaResponse = {
  id: string;
  storageObjectId: string;
  mediaType: ListingMediaType;
  sortOrder: number;
  cover: boolean;
  url: string | null;
  contentType: string;
  sizeBytes: number;
};

export type ListingAddressResponse = import("@/services/vietmap.service").VietmapAddress & { id?: string; listingId?: string };

export type ListingOwner = {
  id: string;
  displayName: string;
  phone: string | null;
  avatarUrl: string | null;
};

export type ListingDetailResponse = {
  operationalStatus?: ListingStatus;
  pendingEditId?: string | null;
  maxMotorbikeCount?: number | null;
  maxCarCount?: number | null;
  policies?: Array<{ code: string; label: string; displayValue: string }>;
  id: string;
  ownerId: string;
  branchId?: string | null;
  branchName?: string | null;
  title: string;
  description: string;
  category: ListingCategory;
  status: ListingStatus;
  availableFrom: string;
  areaM2: number;
  pricing: ListingPricingRequest;
  apartmentDetail?: ApartmentDetailRequest | null;
  houseDetail?: HouseDetailRequest | null;
  officeDetail?: OfficeDetailRequest | null;
  commercialDetail?: CommercialDetailRequest | null;
  roomDetail?: RoomDetailRequest | null;
  amenities: ListingOptionItemResponse[];
  customAmenities: string[];
  furnishings: ListingFurnishingResponse[];
  charges: ListingChargeRequest[];
  address?: ListingAddressResponse | null;
  owner?: ListingOwner | null;
  media: ListingMediaResponse[];
  viewingDays?: DayOfWeek[];
  viewingSlots?: ViewingSlot[];
  active: boolean;
  statusReason: string | null;
  submittedAt: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  statusChangedAt: string | null;
  statusChangedBy: string | null;
  version: number;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
  viewCount?: number;
};

export type ListingStatusHistoryResponse = {
  id: string;
  fromStatus: ListingStatus | null;
  toStatus: ListingStatus;
  reason: string | null;
  changedBy: string | null;
  changedByDisplayName?: string | null;
  changedByType: ListingStatusActorType;
  createdAt: string;
};

export type AdminListingDetailResponse = {
  protectedRental?: boolean;
  reviewError?: string | null;
  listing: ListingDetailResponse;
  statusHistory: ListingStatusHistoryResponse[];
  pendingEditId?: string | null;
  pendingEdit?: CreateListingRequest | null;
  pendingAddress?: string | null;
  /** Missing on older backends: treat undefined as null. */
  aiReview?: AdminListingAiReview | null;
};

export type AiReviewVerdict = "APPROVE" | "MANUAL" | "REJECT";

export type AdminListingAiReview = {
  verdict: AiReviewVerdict;
  reasons: string[];
  reviewedAt: string;
  model: string | null;
  /** false when the listing changed after the review (stale). */
  current: boolean;
};

export type AdminListingSummaryResponse = {
  operationalStatus?: ListingStatus;
  protectedRental?: boolean;
  pendingEditId?: string | null;
  aiReviewVerdict?: AiReviewVerdict | null;
  id: string;
  title: string;
  category: ListingCategory;
  status: ListingStatus;
  statusReason: string | null;
  branchId?: string | null;
  branchName?: string | null;
  priceAmount: number;
  currency: string;
  priceUnit: PriceUnit;
  coverImageUrl: string | null;
  fullAddress: string | null;
  owner: ListingOwner | null;
  submittedAt: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  statusChangedAt: string | null;
  statusChangedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export interface AdminListingQueryParams {
  page?: number;
  size?: number;
  status?: ListingStatus;
  keyword?: string;
  ownerId?: string;
  category?: ListingCategory;
  fromDate?: string; // YYYY-MM-DD
  toDate?: string;   // YYYY-MM-DD
  sort?: string;     // e.g. "submittedAt,desc"
}
