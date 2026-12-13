const gtmId = "GTM-N8HJKJ3S";

export default function GoogleTagManager() {
  return (
    <script
      dangerouslySetInnerHTML={{
        // gtag() shim: AffiliateLink, the Booking widgets and A/B tests call
        // window.gtag, which GTM does not define. Without this their events
        // are silently dropped. The GA4 Google tag inside the container reads
        // these dataLayer entries.
        __html: `window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId}');`,
      }}
    />
  );
}
