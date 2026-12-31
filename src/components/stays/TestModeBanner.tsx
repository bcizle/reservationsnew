/** Shown whenever LiteAPI runs on a sandbox key: nothing here is a real booking. */
export default function TestModeBanner() {
  return (
    <div className="bg-purple-700 px-4 py-2 text-center text-sm font-semibold text-white">
      Test mode: prices and bookings on this page are not real. Use card 4242 4242 4242 4242.
    </div>
  );
}
