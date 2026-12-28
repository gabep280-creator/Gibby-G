// Business facts used across every page. Change them here, then run `npm run build`.
export default {
  name: 'Cajun Handyman Solutions',
  url: 'https://cajunhandymansolutions.com',
  phone: '(337) 213-1787',
  phoneE164: '+13372131787',
  email: 'Mason@CajunHandymanSolutions.com',
  founder: 'Mason Ball',
  hvacLicense: 'CL04785',
  hoursText: 'Monday to Friday, 9:00 AM to 5:00 PM',
  hours: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '17:00' },

  // Where quote requests are POSTed. /api/quote is worker/index.mjs, which saves them to Cloudflare D1.
  // If empty, the form opens the visitor's email app with the request filled in.
  formEndpoint: '/api/quote',

  // Paste these from the Google Business Profile. Each appears only once it is set.
  googleProfileUrl: '',
  googleMapsEmbedUrl: '',
  socialUrls: [],

  // Real customer reviews only: { quote, name, city, service }
  // `service` is a slug from content/services.mjs; `city` is a town name such as 'Scott'.
  // They show on the homepage and on the matching service and city pages.
  reviews: [],
};
