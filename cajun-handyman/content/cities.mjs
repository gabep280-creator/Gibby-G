// Every town served. Entries with `page` get their own page. Lafayette is covered by the
// homepage, so the two never compete for the same search.
// `label` is the side of the map dot that the name sits on.
export const towns = [
  { name: 'Lafayette', tier: 1, zips: ['70501', '70502', '70503', '70504', '70505', '70506', '70507', '70508', '70509', '70598'], lat: 30.224, lng: -92.02, label: 'r' },
  { name: 'Youngsville', tier: 1, zips: ['70592'], lat: 30.0996, lng: -91.99, label: 'r', page: {
    slug: 'youngsville', parish: 'Lafayette Parish', near: ['broussard', 'milton', 'maurice'],
    lead: 'Repairs, upgrades and licensed HVAC for Youngsville homes and rentals, from the neighborhoods around Sugar Mill Pond to the older streets near downtown.',
    sections: [
      ['Newer homes still need a punch list', 'Youngsville has grown quickly, and many of its houses are fairly new. That tends to mean settlement cracks, nail pops, doors that drift out of line and builder-grade fixtures owners are ready to replace. We handle [drywall repair](/services/drywall-repair), [door adjustments](/services/door-carpentry-repair) and [fixture upgrades](/services/light-fixture-installation) in one visit where we can.'],
      ['For builders working in Youngsville', 'If you are closing out homes here, we take on [punch lists and warranty calls](/services/punch-list) so your crew can stay on the next build.'],
    ],
    picks: ['drywall-repair', 'punch-list', 'ceiling-fan-installation', 'light-fixture-installation', 'hvac-maintenance', 'interior-painting'],
    faq: ['Do you take warranty calls on new Youngsville homes?', 'Yes, on behalf of builders. If you are a homeowner still under warranty, contact your builder first, since outside repairs can affect coverage.'] } },
  { name: 'Broussard', tier: 1, zips: ['70518'], lat: 30.147, lng: -91.961, label: 'r', page: {
    slug: 'broussard', parish: 'Lafayette Parish', near: ['youngsville', 'new-iberia', 'breaux-bridge'],
    lead: 'One team for house repairs, rental make-readies and light commercial maintenance in Broussard.',
    sections: [
      ['Homes and workplaces', 'Broussard mixes neighborhoods with the offices and shops along US 90. We work on residential homes, rentals and light commercial spaces, so a manager with both can use one contact for [ongoing maintenance](/services/property-maintenance).'],
      ['Cooling for shops and add-on rooms', 'A small office, workshop or converted garage is often a good fit for a [ductless mini-split](/services/mini-split-installation), because it cools the space without extending the main system.'],
    ],
    picks: ['property-maintenance', 'mini-split-installation', 'ac-repair', 'outlet-switch-repair', 'exterior-painting', 'turnover'],
    faq: ['Do you work on commercial property in Broussard?', 'Yes, light commercial spaces. Tell us about the building and the work and we will confirm whether it is a fit.'] } },
  { name: 'Carencro', tier: 1, zips: ['70520'], lat: 30.317, lng: -92.049, label: 'l', page: {
    slug: 'carencro', parish: 'Lafayette Parish', near: ['scott', 'breaux-bridge'],
    lead: 'Handyman repairs, painting and licensed HVAC in Carencro, just up I-49 from Lafayette.',
    sections: [
      ['Room to spread out means more to maintain', 'Properties north of Lafayette often come with more yard, longer fence lines and outbuildings. We repair [fences and siding](/services/fence-siding-repair), handle [exterior painting](/services/exterior-painting) and install [security lighting](/services/light-fixture-installation) for the dark corners.'],
      ['Rentals in Carencro', 'We turn units over with [paint, drywall, fixtures and hardware](/services/turnover) handled by the same team, typically within 3 to 5 days for a standard turnover.'],
    ],
    picks: ['fence-siding-repair', 'exterior-painting', 'turnover', 'door-carpentry-repair', 'ac-repair', 'leak-repair'],
    faq: ['Can you repair a fence and paint on the same job?', 'Yes. We can quote the repair and the painting together, so you deal with one team and one estimate.'] } },
  { name: 'Scott', tier: 1, zips: ['70583'], lat: 30.236, lng: -92.095, label: 'b', page: {
    slug: 'scott', parish: 'Lafayette Parish', near: ['duson', 'carencro', 'maurice'],
    lead: 'Home repairs, make-readies and licensed HVAC in Scott, right next door to Lafayette on I-10.',
    sections: [
      ['Old Scott and new Scott', 'Scott has older houses near the original town center and newer subdivisions around it. Older homes tend to call for [carpentry and door repairs](/services/door-carpentry-repair), [outlet replacement](/services/outlet-switch-repair) and [leak repairs](/services/leak-repair). Newer ones more often need touch-ups, fans and lighting.'],
      ['Cooling an older house', 'If a house was built without ductwork, a [mini-split](/services/mini-split-installation) adds cooling and heating with only a small opening through the wall.'],
    ],
    picks: ['door-carpentry-repair', 'outlet-switch-repair', 'leak-repair', 'mini-split-installation', 'flooring-installation', 'drywall-repair'],
    faq: ['Do you handle small jobs in Scott?', 'Yes. Group a few small repairs into one list and we can usually deal with them more efficiently.'] } },
  { name: 'Duson', tier: 1, zips: ['70529'], lat: 30.236, lng: -92.185, label: 't', page: {
    slug: 'duson', parish: 'Lafayette and Acadia parishes', near: ['scott', 'maurice'],
    lead: 'Repairs, painting and HVAC service in Duson, without waiting on a contractor to decide the drive is worth it.',
    sections: [
      ['Put it all on one list', 'When you are a little way out of Lafayette, it helps to get several things done in one trip. Send us everything: the [leaking faucet](/services/leak-repair), the [dead outlet](/services/outlet-switch-repair), the fence section and the AC that is not keeping up.'],
      ['Look after the outside', 'Open lots take the full force of sun, wind and rain. [Siding repairs](/services/fence-siding-repair) and [exterior paint](/services/exterior-painting) keep water out of the wall.'],
    ],
    picks: ['leak-repair', 'outlet-switch-repair', 'fence-siding-repair', 'exterior-painting', 'hvac-maintenance', 'property-maintenance'],
    faq: ['Is Duson inside your regular service area?', 'Yes. Duson is one of our primary service areas.'] } },
  { name: 'Milton', tier: 1, zips: ['70558'], lat: 30.104, lng: -92.076, label: 't', page: {
    slug: 'milton', parish: 'Lafayette Parish', near: ['maurice', 'youngsville'],
    lead: 'Handyman and HVAC service for Milton homeowners, landlords and builders in south Lafayette Parish.',
    sections: [
      ['Keeping up with the house', 'Milton sits near the Vermilion River in the south of the parish, and humidity is a year-round fact. We repair [water-damaged drywall](/services/water-damaged-drywall-repair), replace [swollen baseboards](/services/trim-baseboard-installation) and [tune up AC systems](/services/hvac-maintenance) so they remove moisture properly.'],
      ['Updating a family home', 'New [flooring](/services/flooring-installation), fresh [interior paint](/services/interior-painting) and better lighting can change a house without the disruption of a remodel.'],
    ],
    picks: ['water-damaged-drywall-repair', 'trim-baseboard-installation', 'flooring-installation', 'hvac-maintenance', 'interior-painting', 'ceiling-fan-installation'],
    faq: ['Can you help with a humid house in Milton?', 'Yes. We start with the AC system, since a dirty coil or an oversized unit can leave a house cool but damp.'] } },
  { name: 'Maurice', tier: 1, zips: ['70555'], lat: 30.109, lng: -92.124, label: 'l', page: {
    slug: 'maurice', parish: 'Vermilion Parish', near: ['milton', 'scott', 'youngsville'],
    lead: 'Repairs, builder support and licensed HVAC in Maurice, a short drive down US 167 from Lafayette.',
    sections: [
      ['Growing along US 167', 'Maurice has seen steady building between Lafayette and Abbeville. We support [builders with punch lists](/services/punch-list) and help homeowners with what comes after closing: fans, fixtures, trim and touch-ups.'],
      ['Country properties too', 'For homes on larger lots, we handle [fence and siding repair](/services/fence-siding-repair), [door repairs](/services/door-carpentry-repair) and cooling for workshops and add-on rooms with [mini-splits](/services/mini-split-installation).'],
    ],
    picks: ['punch-list', 'mini-split-installation', 'fence-siding-repair', 'ceiling-fan-installation', 'trim-baseboard-installation', 'ac-repair'],
    faq: ['Do you work in Vermilion Parish?', 'Yes. Maurice is a primary service area, and we also serve Abbeville, Erath and Kaplan.'] } },
  { name: 'Breaux Bridge', tier: 2, zips: ['70517'], lat: 30.273, lng: -91.899, label: 'r', page: {
    slug: 'breaux-bridge', parish: 'St. Martin Parish', near: ['broussard', 'carencro'],
    lead: 'Careful repairs for Breaux Bridge homes, rentals and guest properties along Bayou Teche.',
    sections: [
      ['Respect for older houses', 'Breaux Bridge has plenty of older homes with character, and they need repairs that suit them. We take care of [doors, trim and cabinets](/services/door-carpentry-repair), prep and paint [exteriors](/services/exterior-painting), and add [ductless cooling](/services/mini-split-installation) where ductwork would mean tearing into the house.'],
      ['Rentals and guest properties', 'If you host visitors or rent long term, we can handle the repairs and touch-ups between stays and take on [ongoing maintenance](/services/property-maintenance).'],
    ],
    picks: ['door-carpentry-repair', 'exterior-painting', 'mini-split-installation', 'property-maintenance', 'leak-repair', 'drywall-repair'],
    faq: ['Can you cool an older Breaux Bridge home without ducts?', 'Yes. A mini-split is made for that. We size it for the room and run the lines through a small wall opening.'] } },
  { name: 'New Iberia', tier: 2, zips: ['70560', '70562', '70563'], lat: 30.003, lng: -91.819, label: 'l', page: {
    slug: 'new-iberia', parish: 'Iberia Parish', near: ['broussard', 'youngsville'],
    lead: 'Rental turnovers, property maintenance and licensed HVAC in New Iberia for owners who need one dependable contact.',
    sections: [
      ['Support for landlords and managers', 'New Iberia is one of our focus areas for property managers. We handle [turnovers](/services/turnover), repair requests and [routine maintenance](/services/property-maintenance), and we can work with your system for work orders and invoices.'],
      ['Older homes near the Teche', 'Historic and older houses often need [electrical fixture and outlet repairs](/services/electrical-plumbing), careful [drywall work](/services/drywall-repair) and a plan for cooling rooms that never had ductwork.'],
    ],
    picks: ['turnover', 'property-maintenance', 'electrical-plumbing', 'ac-repair', 'interior-painting', 'flooring-installation'],
    faq: ['Can you maintain several rentals in New Iberia?', 'Yes. Send us the addresses and we can discuss a maintenance plan that groups the visits.'] } },
  { name: 'St. Martinville', tier: 2, zips: ['70582'], lat: 30.125, lng: -91.833, label: 'r' },
  { name: 'Abbeville', tier: 2, zips: ['70510', '70511'], lat: 29.975, lng: -92.134, label: 'l' },
  { name: 'Erath', tier: 2, zips: ['70533'], lat: 29.958, lng: -92.036, label: 'b' },
  { name: 'Delcambre', tier: 2, zips: ['70528'], lat: 29.948, lng: -91.989, label: 'r' },
  { name: 'Rayne', tier: 2, zips: ['70578'], lat: 30.235, lng: -92.268, label: 'b' },
  { name: 'Church Point', tier: 2, zips: ['70525'], lat: 30.403, lng: -92.215, label: 'l' },
  { name: 'Opelousas', tier: 3, zips: ['70570', '70571'], lat: 30.533, lng: -92.081, label: 'r' },
  { name: 'Sunset', tier: 3, zips: ['70584'], lat: 30.411, lng: -92.068, label: 'l' },
  { name: 'Grand Coteau', tier: 3, zips: ['70541'], lat: 30.42, lng: -92.044, label: 't' },
  { name: 'Arnaudville', tier: 3, zips: ['70512'], lat: 30.398, lng: -91.931, label: 'r' },
  { name: 'Kaplan', tier: 3, zips: ['70548'], lat: 29.999, lng: -92.285, label: 'l' },
  { name: 'Crowley', tier: 3, zips: ['70526', '70527'], lat: 30.214, lng: -92.375, label: 'b' },
  { name: 'Jennings', tier: 3, zips: ['70546'], lat: 30.222, lng: -92.657, label: 'b' },
  { name: 'Eunice', tier: 3, zips: ['70535'], lat: 30.494, lng: -92.418, label: 'r' },
];
