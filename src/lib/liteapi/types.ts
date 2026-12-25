/** Shapes we read from LiteAPI. Only the fields we use are typed. */

export interface Money {
  amount: number;
  currency: string;
}

export interface TaxOrFee {
  included: boolean;
  description?: string;
  amount: number;
  currency: string;
}

export interface CancelPolicyInfo {
  cancelTime: string;
  amount: number;
  currency: string;
  type?: string;
}

export interface CancellationPolicies {
  cancelPolicyInfos?: CancelPolicyInfo[];
  hotelRemarks?: string[];
  /** "RFN" = refundable, "NRFN" = non-refundable. */
  refundableTag?: string;
}

export interface Rate {
  rateId: string;
  name: string;
  boardName?: string;
  boardType?: string;
  maxOccupancy?: number;
  retailRate: {
    total: Money[];
    suggestedSellingPrice?: (Money & { source?: string })[];
    taxesAndFees?: TaxOrFee[] | null;
  };
  cancellationPolicies?: CancellationPolicies;
}

export interface RoomType {
  roomTypeId: string;
  offerId: string;
  rates: Rate[];
  offerRetailRate?: Money[];
}

export interface HotelRates {
  hotelId: string;
  roomTypes: RoomType[];
}

export interface HotelSummary {
  id: string;
  name: string;
  hotelDescription?: string;
  country?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  zip?: string;
  main_photo?: string;
  thumbnail?: string;
  stars?: number;
  rating?: number;
  reviewCount?: number;
}

export interface HotelDetails {
  id: string;
  name: string;
  hotelDescription?: string;
  hotelImportantInformation?: string;
  checkinCheckoutTimes?: {
    checkout?: string;
    checkin_start?: string;
    checkin_end?: string;
  };
  hotelImages?: { url: string; urlHd?: string; caption?: string; defaultImage?: boolean }[];
  main_photo?: string;
  country?: string;
  city?: string;
  address?: string;
  zip?: string;
  starRating?: number;
  location?: { latitude?: number; longitude?: number };
  hotelFacilities?: string[];
  rating?: number;
  reviewCount?: number;
}

export interface Prebook {
  prebookId: string;
  offerId?: string;
  hotelId: string;
  checkin: string;
  checkout: string;
  currency: string;
  price: number;
  suggestedSellingPrice?: Money & { source?: string };
  termsAndConditions?: string;
  priceDifferencePercent?: number;
  cancellationChanged?: boolean;
  boardChanged?: boolean;
  transactionId?: string;
  secretKey?: string;
  roomTypes: { rates: Rate[] }[];
}

export interface Booking {
  bookingId: string;
  clientReference?: string;
  status: string;
  hotelConfirmationCode?: string;
  checkin: string;
  checkout: string;
  hotel?: { hotelId: string; name: string };
  holder?: { firstName?: string; lastName?: string; email?: string; phone?: string };
  bookedRooms?: {
    roomType?: { name?: string } | string;
    boardName?: string;
    adults?: number;
    children?: number;
  }[];
  price: number;
  currency: string;
  cancellationPolicies?: CancellationPolicies;
  createdAt?: string;
}

/** What the rates API route sends to the browser for one room offer. */
export interface OfferView {
  offerId: string;
  roomName: string;
  boardName: string;
  refundable: boolean;
  /** ISO time until which cancelling is free, if any. */
  freeCancelUntil?: string;
  /** Charged online at checkout. */
  payNow: number;
  /** Mandatory fees the hotel collects at the property (resort fees etc). */
  payAtHotel: number;
  /** All-in price for the stay: payNow + payAtHotel. Shown first. */
  allInTotal: number;
  currency: string;
  nights: number;
}
