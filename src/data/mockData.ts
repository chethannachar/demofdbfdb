export type DonationStatus = 'Available' | 'Matched' | 'Partially allocated' | 'Collected' | 'Cancelled'
export type SafetyStatus = 'Eligible' | 'Manual Review' | 'Rejected'
export type DeliveryStatus = 'Assigned' | 'Accepted' | 'Picked Up' | 'Delivered'

export type Donation = {
  id: string
  restaurant: string
  food: string
  category: string
  quantity: number
  portions: number
  prepared: string
  expires: string
  location: string
  status: DonationStatus
  safety: SafetyStatus
  storage: string
  packaging: string
  allergens: string
  diet: string
  safetyReason?: string
  safetyAssessedAt?: string
}

export type Allocation = { id: string; donationId: string; ngoId: string; portions: number; status: 'Offered' | 'Accepted' | 'Redistributed' }
export type Delivery = { id: string; volunteerId: string; donationId: string; ngoId: string; status: DeliveryStatus; pickup: string; destination: string }
export type DemoData = {
  donations: Donation[]
  allocations: Allocation[]
  deliveries: Delivery[]
  waste: { id: string; category: string; quantity: number; location: string; partner: string; status: string }[]
  distributions: { id: string; groupId: string; donationId: string; portions: number; date: string }[]
  activities: { id: string; title: string; detail: string; time: string; icon: string }[]
}

export const initialDonations: Donation[] = [
  { id: 'FD-1048', restaurant: 'Green Bowl Kitchen', food: 'Vegetable pulao', category: 'Prepared meals', quantity: 18, portions: 72, prepared: '2026-11-28T15:40', expires: '2026-11-28T20:30', location: 'HSR Layout', status: 'Partially allocated', safety: 'Eligible', storage: 'Hot hold, above 60°C', packaging: 'Sealed food-grade trays', allergens: 'Dairy', diet: 'Vegetarian' },
  { id: 'FD-1047', restaurant: 'The Daily Loaf', food: 'Sourdough & rolls', category: 'Bakery', quantity: 9, portions: 36, prepared: '2026-11-28T13:15', expires: '2026-11-29T10:00', location: 'Indiranagar', status: 'Available', safety: 'Eligible', storage: 'Cool, dry place', packaging: 'Paper bags in crate', allergens: 'Gluten', diet: 'Vegetarian' },
  { id: 'FD-1046', restaurant: 'Olive & Thyme', food: 'Seasonal fruit boxes', category: 'Fresh produce', quantity: 24, portions: 60, prepared: '2026-11-28T11:00', expires: '2026-11-30T18:00', location: 'Koramangala', status: 'Matched', safety: 'Eligible', storage: 'Refrigerated', packaging: 'Vented reusable crates', allergens: 'None', diet: 'Vegan' },
  { id: 'FD-1045', restaurant: 'Mango Tree Canteen', food: 'Chana masala & rice', category: 'Prepared meals', quantity: 14, portions: 56, prepared: '2026-11-28T14:00', expires: '2026-11-28T19:00', location: 'HSR Layout', status: 'Collected', safety: 'Eligible', storage: 'Hot hold, above 60°C', packaging: 'Sealed food-grade trays', allergens: 'None', diet: 'Vegan' },
  { id: 'FD-1044', restaurant: 'Little Fern Cafe', food: 'Lentil soup', category: 'Prepared meals', quantity: 8, portions: 32, prepared: '2026-11-28T09:30', expires: '2026-11-28T17:00', location: 'Jayanagar', status: 'Available', safety: 'Manual Review', storage: 'Refrigerated at 4°C', packaging: 'Lidded containers', allergens: 'Celery', diet: 'Vegan' },
  { id: 'FD-1043', restaurant: 'Cedar House', food: 'Paneer wraps', category: 'Prepared meals', quantity: 11, portions: 44, prepared: '2026-11-28T16:05', expires: '2026-11-28T21:00', location: 'Whitefield', status: 'Available', safety: 'Eligible', storage: 'Refrigerated at 4°C', packaging: 'Individually wrapped', allergens: 'Dairy, gluten', diet: 'Vegetarian' },
]

export const ngos = [
  { id: 'NG-01', name: 'Annadata Foundation', location: 'HSR Layout', serviceArea: 'HSR · BTM · Bommanahalli', capacity: 150, used: 82, categories: ['Prepared meals', 'Fresh produce'], verified: true, need: 'Prepared meals, vegetables', contact: 'Coordinator: Meera S.' },
  { id: 'NG-02', name: 'Seva Kitchen Collective', location: 'Koramangala', serviceArea: 'Koramangala · Ejipura', capacity: 110, used: 64, categories: ['Prepared meals', 'Bakery'], verified: true, need: 'Vegan meals, bakery', contact: 'Coordinator: Rahul K.' },
  { id: 'NG-03', name: 'Hope Street Pantry', location: 'Indiranagar', serviceArea: 'Indiranagar · Domlur', capacity: 90, used: 38, categories: ['Bakery', 'Fresh produce'], verified: true, need: 'Fruit, bread, shelf-stable food', contact: 'Coordinator: Anita P.' },
  { id: 'NG-04', name: 'Udaya Community Trust', location: 'Jayanagar', serviceArea: 'Jayanagar · JP Nagar', capacity: 125, used: 121, categories: ['Prepared meals', 'Fresh produce'], verified: false, need: 'Vegetarian meals', contact: 'Verification in progress' },
]

export const volunteers = [
  { id: 'V-01', name: 'Aarav Nair', area: 'HSR Layout', vehicle: 'Motorcycle', capacity: 28, availability: 'Available' },
  { id: 'V-02', name: 'Diya Menon', area: 'Koramangala', vehicle: 'Hatchback', capacity: 75, availability: 'On delivery' },
  { id: 'V-03', name: 'Kabir Shah', area: 'Indiranagar', vehicle: 'Bicycle', capacity: 18, availability: 'Available' },
  { id: 'V-04', name: 'Isha Rao', area: 'Jayanagar', vehicle: 'Scooter', capacity: 32, availability: 'Available' },
]

export const beneficiaryGroups = [
  { id: 'BG-01', name: 'Sunrise Children’s Centre', location: 'HSR Layout', size: 42, diet: 'Vegetarian, no peanuts', contact: 'Suma R.' },
  { id: 'BG-02', name: 'Namma Neighbourhood Seniors', location: 'Koramangala', size: 28, diet: 'Soft foods, low salt', contact: 'Joseph D.' },
  { id: 'BG-03', name: 'Shanti Women’s Shelter', location: 'Indiranagar', size: 36, diet: 'Vegetarian', contact: 'Farah A.' },
  { id: 'BG-04', name: 'Little Steps Learning Hub', location: 'Jayanagar', size: 54, diet: 'No restrictions', contact: 'Kavya M.' },
]

export const initialDemoData: DemoData = {
  donations: initialDonations,
  allocations: [
    { id: 'AL-201', donationId: 'FD-1048', ngoId: 'NG-01', portions: 32, status: 'Accepted' },
    { id: 'AL-202', donationId: 'FD-1046', ngoId: 'NG-03', portions: 40, status: 'Offered' },
    { id: 'AL-203', donationId: 'FD-1045', ngoId: 'NG-02', portions: 56, status: 'Accepted' },
  ],
  deliveries: [
    { id: 'DL-81', volunteerId: 'V-01', donationId: 'FD-1048', ngoId: 'NG-01', status: 'Picked Up', pickup: 'Green Bowl Kitchen · HSR', destination: 'Annadata Foundation · HSR' },
    { id: 'DL-82', volunteerId: 'V-02', donationId: 'FD-1046', ngoId: 'NG-03', status: 'Accepted', pickup: 'Olive & Thyme · Koramangala', destination: 'Hope Street Pantry · Indiranagar' },
    { id: 'DL-83', volunteerId: 'V-03', donationId: 'FD-1047', ngoId: 'NG-02', status: 'Assigned', pickup: 'The Daily Loaf · Indiranagar', destination: 'Seva Kitchen Collective · Koramangala' },
  ],
  waste: [
    { id: 'OW-31', category: 'Vegetable trimmings', quantity: 12, location: 'Green Bowl Kitchen · HSR', partner: 'SoilCycle Bengaluru', status: 'Scheduled' },
    { id: 'OW-30', category: 'Coffee grounds', quantity: 8, location: 'Little Fern Cafe · Jayanagar', partner: 'City Compost Co-op', status: 'Collected' },
    { id: 'OW-29', category: 'Fruit peel & pulp', quantity: 6, location: 'Olive & Thyme · Koramangala', partner: 'SoilCycle Bengaluru', status: 'Processing' },
  ],
  distributions: [
    { id: 'DS-11', groupId: 'BG-01', donationId: 'FD-1045', portions: 26, date: '2026-11-28' },
    { id: 'DS-10', groupId: 'BG-02', donationId: 'FD-1048', portions: 18, date: '2026-11-28' },
    { id: 'DS-09', groupId: 'BG-03', donationId: 'FD-1046', portions: 24, date: '2026-11-27' },
  ],
  activities: [
    { id: 'AC-1', title: 'Donation picked up', detail: 'Aarav collected 32 portions from Green Bowl Kitchen', time: '12 min ago', icon: 'truck' },
    { id: 'AC-2', title: 'New donation added', detail: 'The Daily Loaf listed 36 bakery portions', time: '38 min ago', icon: 'plus' },
    { id: 'AC-3', title: 'NGO match accepted', detail: 'Hope Street Pantry accepted seasonal fruit boxes', time: '1 hr ago', icon: 'check' },
    { id: 'AC-4', title: 'Safety review needed', detail: 'Lentil soup is waiting for a manual check', time: '2 hrs ago', icon: 'shield' },
  ],
}

export const weeklyActivity = [
  { day: 'Mon', meals: 184, donations: 12 }, { day: 'Tue', meals: 226, donations: 15 },
  { day: 'Wed', meals: 198, donations: 13 }, { day: 'Thu', meals: 287, donations: 19 },
  { day: 'Fri', meals: 246, donations: 17 }, { day: 'Sat', meals: 342, donations: 24 },
  { day: 'Sun', meals: 318, donations: 21 },
]

export const categoryData = [
  { name: 'Prepared meals', value: 42, color: '#286b50' }, { name: 'Fresh produce', value: 26, color: '#78a987' },
  { name: 'Bakery', value: 18, color: '#d8a35d' }, { name: 'Dairy', value: 9, color: '#88a8b6' },
  { name: 'Other', value: 5, color: '#c7d0c8' },
]

export const restaurantTrend = [
  { day: 'Mon', prepared: 284, sold: 221, donated: 38, discarded: 25 }, { day: 'Tue', prepared: 310, sold: 249, donated: 42, discarded: 19 },
  { day: 'Wed', prepared: 296, sold: 228, donated: 45, discarded: 23 }, { day: 'Thu', prepared: 338, sold: 270, donated: 48, discarded: 20 },
  { day: 'Fri', prepared: 362, sold: 285, donated: 51, discarded: 26 }, { day: 'Sat', prepared: 426, sold: 335, donated: 62, discarded: 29 },
  { day: 'Sun', prepared: 391, sold: 308, donated: 56, discarded: 27 },
]

export function loadDemoData(): DemoData {
  try {
    const saved = localStorage.getItem('food-rescue-demo-v1')
    return saved ? { ...initialDemoData, ...JSON.parse(saved) as Partial<DemoData> } : structuredClone(initialDemoData)
  } catch {
    return structuredClone(initialDemoData)
  }
}
