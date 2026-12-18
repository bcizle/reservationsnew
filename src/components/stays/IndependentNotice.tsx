interface Props {
  hotelName?: string;
}

/**
 * Required on every hotel and checkout page. We sell rooms at these hotels
 * through our booking partner; we are not the hotel and must never look like it.
 */
export default function IndependentNotice({ hotelName }: Props) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <strong>Reservations New is an independent travel booking site.</strong>{" "}
      We are not {hotelName ? <>{hotelName}</> : "the hotel"} and are not affiliated with or endorsed by
      {hotelName ? " it" : " any hotel we list"}. Rooms are booked through our partner Nuitée (LiteAPI). For
      changes to your stay, contact us, not the hotel.
    </div>
  );
}
