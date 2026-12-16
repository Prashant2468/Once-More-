import { addDays, REFERENCE_TODAY } from '../utils/formatters.js';

export const BUSINESS_CATEGORIES = [
  'Cafe',
  'Bakery',
  'Juice Shop',
  'Restaurant',
  'Fast Food',
  'Food Stall',
  'Dessert',
];

export const SUBSCRIPTION_PLANS = ['Starter', 'Growth', 'Pro'];

// 12 Shop Owners (1 owner per shop, satisfying >= 8 shops & >= 12 shop owners)
export const INITIAL_SHOPS = [
  {
    id: 'SHP-1001',
    name: 'ABC Cafe',
    ownerName: 'Rohan Mehta',
    ownerMobile: '+91 98250 11234',
    ownerEmail: 'rohan@abccafe.in',
    category: 'Cafe',
    address: 'Shop 12, CG Road, Navrangpura, Ahmedabad, Gujarat 380009',
    registrationDate: '2026-01-18',
    status: 'Active',
    subscriptionPlan: 'Growth',
    logoColor: '#F75D3E',
  },
  {
    id: 'SHP-1002',
    name: 'Royal Bakery',
    ownerName: 'Kavita Sharma',
    ownerMobile: '+91 98791 22345',
    ownerEmail: 'kavita@royalbakery.in',
    category: 'Bakery',
    address: '44 MG Road, Camp, Pune, Maharashtra 411001',
    registrationDate: '2026-02-09',
    status: 'Active',
    subscriptionPlan: 'Pro',
    logoColor: '#111317',
  },
  {
    id: 'SHP-1003',
    name: 'Fresh Juice Corner',
    ownerName: 'Suresh Nair',
    ownerMobile: '+91 98450 33456',
    ownerEmail: 'suresh@freshjuice.in',
    category: 'Juice Shop',
    address: '8 Indiranagar 100ft Rd, Bengaluru, Karnataka 560038',
    registrationDate: '2026-03-14',
    status: 'Active',
    subscriptionPlan: 'Starter',
    logoColor: '#10B981',
  },
  {
    id: 'SHP-1004',
    name: 'XYZ Pizza',
    ownerName: 'Vikram Malhotra',
    ownerMobile: '+91 98111 44567',
    ownerEmail: 'vikram@xyzpizza.in',
    category: 'Restaurant',
    address: 'G-5 Connaught Place, New Delhi, Delhi 110001',
    registrationDate: '2026-04-02',
    status: 'Active',
    subscriptionPlan: 'Pro',
    logoColor: '#EF4444',
  },
  {
    id: 'SHP-1005',
    name: 'The Burger House',
    ownerName: 'Ananya Verma',
    ownerMobile: '+91 98202 55678',
    ownerEmail: 'ananya@burgerhouse.in',
    category: 'Fast Food',
    address: '21 Linking Road, Bandra West, Mumbai, Maharashtra 400050',
    registrationDate: '2026-05-19',
    status: 'Active',
    subscriptionPlan: 'Growth',
    logoColor: '#F59E0B',
  },
  {
    id: 'SHP-1006',
    name: 'Green Leaf Restaurant',
    ownerName: 'Mahesh Iyer',
    ownerMobile: '+91 98401 66789',
    ownerEmail: 'mahesh@greenleaf.in',
    category: 'Restaurant',
    address: '14 Anna Nagar East, Chennai, Tamil Nadu 600102',
    registrationDate: '2026-06-25',
    status: 'Active',
    subscriptionPlan: 'Pro',
    logoColor: '#059669',
  },
  {
    id: 'SHP-1007',
    name: 'City Food Stall',
    ownerName: 'Deepak Yadav',
    ownerMobile: '+91 98290 77890',
    ownerEmail: 'deepak@cityfoodstall.in',
    category: 'Food Stall',
    address: 'MI Road, Panch Batti, Jaipur, Rajasthan 302001',
    registrationDate: '2026-07-11',
    status: 'Inactive',
    subscriptionPlan: 'Starter',
    logoColor: '#6B7280',
  },
  {
    id: 'SHP-1008',
    name: 'Sweet Corner',
    ownerName: 'Nidhi Kulkarni',
    ownerMobile: '+91 98220 88901',
    ownerEmail: 'nidhi@sweetcorner.in',
    category: 'Bakery',
    address: '102 FC Road, Shivajinagar, Pune, Maharashtra 411004',
    registrationDate: '2026-08-17',
    status: 'Active',
    subscriptionPlan: 'Growth',
    logoColor: '#EC4899',
  },
  {
    id: 'SHP-1009',
    name: 'Brew & Bean',
    ownerName: 'Arjun Kapoor',
    ownerMobile: '+91 98180 99012',
    ownerEmail: 'arjun@brewandbean.in',
    category: 'Cafe',
    address: '34 Sector 17 Plaza, Chandigarh 160017',
    registrationDate: '2026-09-28',
    status: 'Active',
    subscriptionPlan: 'Pro',
    logoColor: '#7C3AED',
  },
  {
    id: 'SHP-1010',
    name: 'Spice Garden',
    ownerName: 'Farhan Siddiqui',
    ownerMobile: '+91 98490 10123',
    ownerEmail: 'farhan@spicegarden.in',
    category: 'Restaurant',
    address: '72 Jubilee Hills, Road No 36, Hyderabad, Telangana 500033',
    registrationDate: '2026-10-20',
    status: 'Suspended',
    subscriptionPlan: 'Growth',
    logoColor: '#DC2626',
  },
  {
    id: 'SHP-1011',
    name: 'Chai Sutta Point',
    ownerName: 'Pooja Joshi',
    ownerMobile: '+91 98260 21234',
    ownerEmail: 'pooja@chaisuttapoint.in',
    category: 'Cafe',
    address: '9 Vijay Nagar Square, Indore, Madhya Pradesh 452010',
    registrationDate: '2026-11-24',
    status: 'Active',
    subscriptionPlan: 'Starter',
    logoColor: '#EA580C',
  },
  {
    id: 'SHP-1012',
    name: 'Bombay Waffle Co.',
    ownerName: 'Karan Deshmukh',
    ownerMobile: '+91 98330 32345',
    ownerEmail: 'karan@bombaywaffle.in',
    category: 'Dessert',
    address: '55 Juhu Tara Road, Mumbai, Maharashtra 400049',
    registrationDate: '2026-12-09',
    status: 'Active',
    subscriptionPlan: 'Growth',
    logoColor: '#F75D3E',
  },
];

// 18 Loyalty Programs across 12 Shops
export const INITIAL_PROGRAMS = [
  {
    id: 'PRG-2001',
    shopId: 'SHP-1001',
    name: 'Coffee Rewards',
    description: 'Collect 10 artisan coffee stamps on dine-in or takeaway orders to unlock a complimentary handcrafted beverage.',
    requiredStamps: 10,
    rewardName: '1 Free Coffee',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-01-20',
  },
  {
    id: 'PRG-2002',
    shopId: 'SHP-1001',
    name: 'Weekend Special',
    description: 'Visit on Saturdays & Sundays to collect 5 stamps and receive an instant 20% discount on your entire bill.',
    requiredStamps: 5,
    rewardName: '20% Discount',
    rewardType: 'Percentage Discount',
    status: 'Active',
    createdAt: '2026-04-12',
  },
  {
    id: 'PRG-2003',
    shopId: 'SHP-1002',
    name: 'Pastry Lover Card',
    description: 'Earn 1 stamp on every bakery purchase above ₹199 and redeem a fresh artisan pastry on the 8th stamp.',
    requiredStamps: 8,
    rewardName: '1 Free Artisan Pastry',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-02-11',
  },
  {
    id: 'PRG-2004',
    shopId: 'SHP-1002',
    name: 'Birthday Cake Club',
    description: 'Seasonal celebration card rewarding loyal cake buyers with ₹250 off any custom celebration cake.',
    requiredStamps: 6,
    rewardName: '₹250 Off Custom Cake',
    rewardType: 'Flat Discount',
    status: 'Inactive',
    createdAt: '2026-05-03',
  },
  {
    id: 'PRG-2005',
    shopId: 'SHP-1003',
    name: 'Juice Rewards',
    description: 'Stay refreshed! Collect 7 stamps on cold-pressed juices and smoothies to enjoy any signature juice free.',
    requiredStamps: 7,
    rewardName: 'Free Juice',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-03-16',
  },
  {
    id: 'PRG-2006',
    shopId: 'SHP-1004',
    name: 'Pizza Rewards',
    description: 'Order any medium or large wood-fired pizza and collect 8 stamps for 20% off your next feast.',
    requiredStamps: 8,
    rewardName: '20% Discount',
    rewardType: 'Percentage Discount',
    status: 'Active',
    createdAt: '2026-04-05',
  },
  {
    id: 'PRG-2007',
    shopId: 'SHP-1004',
    name: 'Garlic Bread Bonus',
    description: 'Quick 4-stamp reward card for regular lunch guests — unlock free cheesy garlic bread.',
    requiredStamps: 4,
    rewardName: 'Free Cheesy Garlic Bread',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-07-18',
  },
  {
    id: 'PRG-2008',
    shopId: 'SHP-1005',
    name: 'Burger Stamp Card',
    description: 'Collect 6 stamps across any burger combo and get a Classic Smash Burger absolutely free.',
    requiredStamps: 6,
    rewardName: '1 Free Smash Burger',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-05-22',
  },
  {
    id: 'PRG-2009',
    shopId: 'SHP-1005',
    name: 'Combo Upgrade',
    description: 'Earn 5 stamps on evening orders to get complimentary peri-peri fries and chilled beverage.',
    requiredStamps: 5,
    rewardName: 'Free Fries & Drink',
    rewardType: 'Free Add-on',
    status: 'Active',
    createdAt: '2026-08-01',
  },
  {
    id: 'PRG-2010',
    shopId: 'SHP-1006',
    name: 'Thali Loyalty',
    description: 'Daily lunch loyalty card: 10 thali visits unlock 1 Special Maharaja Thali on the house.',
    requiredStamps: 10,
    rewardName: '1 Free Special Thali',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-06-28',
  },
  {
    id: 'PRG-2011',
    shopId: 'SHP-1006',
    name: 'Family Dinner Perks',
    description: 'Dine with family and collect 5 stamps for 15% off your total dinner bill.',
    requiredStamps: 5,
    rewardName: '15% Off Total Bill',
    rewardType: 'Percentage Discount',
    status: 'Active',
    createdAt: '2026-09-10',
  },
  {
    id: 'PRG-2012',
    shopId: 'SHP-1007',
    name: 'Chaat Stamp Pass',
    description: 'Collect 6 stamps on evening street food orders and get a complimentary chaat platter.',
    requiredStamps: 6,
    rewardName: '1 Free Chaat Plate',
    rewardType: 'Free Product',
    status: 'Inactive',
    createdAt: '2026-07-14',
  },
  {
    id: 'PRG-2013',
    shopId: 'SHP-1008',
    name: 'Mithai Box Rewards',
    description: 'Collect 8 stamps on assorted mithai boxes and enjoy ₹200 flat off your next festive box.',
    requiredStamps: 8,
    rewardName: '₹200 Off Festive Box',
    rewardType: 'Flat Discount',
    status: 'Active',
    createdAt: '2026-08-20',
  },
  {
    id: 'PRG-2014',
    shopId: 'SHP-1008',
    name: 'Gulab Jamun Treat',
    description: '4-visit sweet treat card for dine-in dessert lovers.',
    requiredStamps: 4,
    rewardName: 'Free Dessert Portion',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-10-05',
  },
  {
    id: 'PRG-2015',
    shopId: 'SHP-1009',
    name: 'Espresso Club',
    description: 'Specialty coffee lovers earn 9 stamps to unlock a complimentary single-origin pour-over.',
    requiredStamps: 9,
    rewardName: 'Free Pour-Over Coffee',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-10-01',
  },
  {
    id: 'PRG-2016',
    shopId: 'SHP-1010',
    name: 'Biryani Lovers',
    description: 'Collect 7 stamps on dum biryani orders for 25% off your next order.',
    requiredStamps: 7,
    rewardName: '25% Off Biryani',
    rewardType: 'Percentage Discount',
    status: 'Inactive',
    createdAt: '2026-10-22',
  },
  {
    id: 'PRG-2017',
    shopId: 'SHP-1011',
    name: 'Kulhad Chai Card',
    description: '10 kulhad chai visits earn 2 complimentary kulhad chais with bun maska.',
    requiredStamps: 10,
    rewardName: '2 Free Kulhad Chais',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-11-26',
  },
  {
    id: 'PRG-2018',
    shopId: 'SHP-1012',
    name: 'Waffle Mania',
    description: 'Collect 6 stamps on Belgian waffles & sundaes to claim 1 signature waffle free.',
    requiredStamps: 6,
    rewardName: '1 Free Belgian Waffle',
    rewardType: 'Free Product',
    status: 'Active',
    createdAt: '2026-12-10',
  },
];

// 32 Unique Customers (>= 30 required)
export const INITIAL_CUSTOMERS = [
  { id: 'CUS-3001', name: 'Rahul Patel', mobile: '+91 98765 43210', email: 'rahul.patel@gmail.com', registrationDate: '2026-01-22', status: 'Active' },
  { id: 'CUS-3002', name: 'Amit Shah', mobile: '+91 98251 11022', email: 'amit.shah@yahoo.co.in', registrationDate: '2026-02-04', status: 'Active' },
  { id: 'CUS-3003', name: 'Priya Patel', mobile: '+91 98980 22033', email: 'priya.p@outlook.com', registrationDate: '2026-02-18', status: 'Active' },
  { id: 'CUS-3004', name: 'Neha Desai', mobile: '+91 97240 33044', email: 'neha.desai@gmail.com', registrationDate: '2026-03-03', status: 'Active' },
  { id: 'CUS-3005', name: 'Kunal Joshi', mobile: '+91 98192 44055', email: 'kunal.j@gmail.com', registrationDate: '2026-03-19', status: 'Active' },
  { id: 'CUS-3006', name: 'Sneha Nair', mobile: '+91 98451 55066', email: 'sneha.nair@gmail.com', registrationDate: '2026-04-06', status: 'Active' },
  { id: 'CUS-3007', name: 'Rohan Kulkarni', mobile: '+91 98221 66077', email: '', registrationDate: '2026-04-21', status: 'Active' },
  { id: 'CUS-3008', name: 'Meera Iyer', mobile: '+91 98402 77088', email: 'meera.iyer@gmail.com', registrationDate: '2026-05-08', status: 'Active' },
  { id: 'CUS-3009', name: 'Aditya Rao', mobile: '+91 98803 88099', email: 'aditya.rao@gmail.com', registrationDate: '2026-05-24', status: 'Active' },
  { id: 'CUS-3010', name: 'Divya Menon', mobile: '+91 98470 99100', email: 'divya.menon@icloud.com', registrationDate: '2026-06-11', status: 'Active' },
  { id: 'CUS-3011', name: 'Siddharth Bansal', mobile: '+91 98112 10211', email: 'sid.bansal@gmail.com', registrationDate: '2026-06-29', status: 'Active' },
  { id: 'CUS-3012', name: 'Anjali Verma', mobile: '+91 98203 21322', email: 'anjali.v@gmail.com', registrationDate: '2026-07-12', status: 'Active' },
  { id: 'CUS-3013', name: 'Harshvardhan Singh', mobile: '+91 98291 32433', email: 'harsh.singh@gmail.com', registrationDate: '2026-07-26', status: 'Blocked' },
  { id: 'CUS-3014', name: 'Pooja Bhatia', mobile: '+91 98181 43544', email: 'pooja.bhatia@gmail.com', registrationDate: '2026-08-05', status: 'Active' },
  { id: 'CUS-3015', name: 'Varun Chopra', mobile: '+91 98104 54655', email: '', registrationDate: '2026-08-19', status: 'Active' },
  { id: 'CUS-3016', name: 'Ishita Chatterjee', mobile: '+91 98301 65766', email: 'ishita.c@gmail.com', registrationDate: '2026-09-02', status: 'Active' },
  { id: 'CUS-3017', name: 'Nikhil Agarwal', mobile: '+91 98310 76877', email: 'nikhil.ag@gmail.com', registrationDate: '2026-09-14', status: 'Active' },
  { id: 'CUS-3018', name: 'Tanvi Deshmukh', mobile: '+91 98230 87988', email: 'tanvi.d@gmail.com', registrationDate: '2026-09-29', status: 'Active' },
  { id: 'CUS-3019', name: 'Manish Tiwari', mobile: '+91 98261 98099', email: '', registrationDate: '2026-10-08', status: 'Active' },
  { id: 'CUS-3020', name: 'Riya Kapoor', mobile: '+91 98115 19200', email: 'riya.kapoor@gmail.com', registrationDate: '2026-10-21', status: 'Active' },
  { id: 'CUS-3021', name: 'Gaurav Saxena', mobile: '+91 98970 28311', email: 'gaurav.saxena@gmail.com', registrationDate: '2026-11-02', status: 'Active' },
  { id: 'CUS-3022', name: 'Shreya Sengupta', mobile: '+91 98305 37422', email: 'shreya.s@gmail.com', registrationDate: '2026-11-10', status: 'Active' },
  { id: 'CUS-3023', name: 'Pranav Gokhale', mobile: '+91 98225 46533', email: 'pranav.g@gmail.com', registrationDate: '2026-11-18', status: 'Active' },
  { id: 'CUS-3024', name: 'Aarti Malhotra', mobile: '+91 98118 55644', email: 'aarti.m@gmail.com', registrationDate: '2026-11-25', status: 'Active' },
  { id: 'CUS-3025', name: 'Vivek Choudhary', mobile: '+91 98295 64755', email: '', registrationDate: '2026-11-29', status: 'Blocked' },
  { id: 'CUS-3026', name: 'Kavya Krishnan', mobile: '+91 98409 73866', email: 'kavya.k@gmail.com', registrationDate: '2026-12-02', status: 'Active' },
  { id: 'CUS-3027', name: 'Yashwant Patil', mobile: '+91 98234 82977', email: 'yashwant.p@gmail.com', registrationDate: '2026-12-05', status: 'Active' },
  { id: 'CUS-3028', name: 'Nandini Gupta', mobile: '+91 98109 91088', email: 'nandini.g@gmail.com', registrationDate: '2026-12-08', status: 'Active' },
  { id: 'CUS-3029', name: 'Tarun Khanna', mobile: '+91 98188 12199', email: 'tarun.khanna@gmail.com', registrationDate: '2026-12-10', status: 'Active' },
  { id: 'CUS-3030', name: 'Simran Kaur', mobile: '+91 98140 23210', email: 'simran.kaur@gmail.com', registrationDate: '2026-12-12', status: 'Active' },
  { id: 'CUS-3031', name: 'Devansh Trivedi', mobile: '+91 98255 34321', email: 'devansh.t@gmail.com', registrationDate: '2026-12-14', status: 'Active' },
  { id: 'CUS-3032', name: 'Aishwarya Reddy', mobile: '+91 98495 45432', email: 'aishwarya.r@gmail.com', registrationDate: '2026-12-15', status: 'Active' },
];

/**
 * Membership specifications:
 * Each entry generates mathematically consistent:
 * - membership record
 * - stampTransactions (total visits/stamps issued)
 * - rewardRedemptions (when cyclesCompleted > 0 or status === 'Redeemed')
 *
 * Formula:
 * - totalStampsIssuedForMembership = (cyclesCompleted * requiredStamps) + currentStamps
 * - If status === 'Redeemed' and currentStamps === 0, cyclesCompleted >= 1
 */
const MEMBERSHIP_SPECS = [
  // Showcase: Rahul Patel (CUS-3001) across 3 shops (matches prompt examples!)
  { id: 'MEM-4001', customerId: 'CUS-3001', programId: 'PRG-2001', enrollmentDate: '2026-01-25', currentStamps: 6, cyclesCompleted: 1, lastVisitDate: '2026-12-14', status: 'In Progress' }, // ABC Cafe -> Coffee Rewards (6/10, + 1 prior redemption = 16 stamps)
  { id: 'MEM-4002', customerId: 'CUS-3001', programId: 'PRG-2006', enrollmentDate: '2026-04-12', currentStamps: 8, cyclesCompleted: 0, lastVisitDate: '2026-12-12', status: 'Reward Ready' }, // XYZ Pizza -> Pizza Rewards (8/8)
  { id: 'MEM-4003', customerId: 'CUS-3001', programId: 'PRG-2005', enrollmentDate: '2026-05-02', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-09', status: 'In Progress' }, // Fresh Juice Corner -> Juice Rewards (3/7)

  // ABC Cafe -> Coffee Rewards (PRG-2001, req: 10)
  { id: 'MEM-4004', customerId: 'CUS-3002', programId: 'PRG-2001', enrollmentDate: '2026-02-06', currentStamps: 10, cyclesCompleted: 1, lastVisitDate: '2026-12-15', status: 'Reward Ready' }, // Amit Shah 10/10
  { id: 'MEM-4005', customerId: 'CUS-3003', programId: 'PRG-2001', enrollmentDate: '2026-02-20', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-11', status: 'In Progress' }, // Priya Patel 3/10
  { id: 'MEM-4006', customerId: 'CUS-3004', programId: 'PRG-2001', enrollmentDate: '2026-03-08', currentStamps: 8, cyclesCompleted: 1, lastVisitDate: '2026-12-15', status: 'In Progress' }, // Neha Desai 8/10
  { id: 'MEM-4007', customerId: 'CUS-3005', programId: 'PRG-2001', enrollmentDate: '2026-03-22', currentStamps: 0, cyclesCompleted: 1, lastVisitDate: '2026-12-04', status: 'Redeemed' },
  { id: 'MEM-4008', customerId: 'CUS-3011', programId: 'PRG-2001', enrollmentDate: '2026-07-02', currentStamps: 5, cyclesCompleted: 0, lastVisitDate: '2026-12-10', status: 'In Progress' },
  { id: 'MEM-4009', customerId: 'CUS-3016', programId: 'PRG-2001', enrollmentDate: '2026-09-05', currentStamps: 9, cyclesCompleted: 0, lastVisitDate: '2026-12-13', status: 'In Progress' },
  { id: 'MEM-4010', customerId: 'CUS-3026', programId: 'PRG-2001', enrollmentDate: '2026-12-03', currentStamps: 4, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },

  // ABC Cafe -> Weekend Special (PRG-2002, req: 5)
  { id: 'MEM-4011', customerId: 'CUS-3002', programId: 'PRG-2002', enrollmentDate: '2026-04-18', currentStamps: 5, cyclesCompleted: 1, lastVisitDate: '2026-12-13', status: 'Reward Ready' },
  { id: 'MEM-4012', customerId: 'CUS-3004', programId: 'PRG-2002', enrollmentDate: '2026-05-03', currentStamps: 2, cyclesCompleted: 1, lastVisitDate: '2026-12-06', status: 'In Progress' },
  { id: 'MEM-4013', customerId: 'CUS-3012', programId: 'PRG-2002', enrollmentDate: '2026-07-19', currentStamps: 0, cyclesCompleted: 2, lastVisitDate: '2026-12-05', status: 'Redeemed' },
  { id: 'MEM-4014', customerId: 'CUS-3020', programId: 'PRG-2002', enrollmentDate: '2026-10-25', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-12', status: 'In Progress' },

  // Royal Bakery -> Pastry Lover Card (PRG-2003, req: 8)
  { id: 'MEM-4015', customerId: 'CUS-3003', programId: 'PRG-2003', enrollmentDate: '2026-02-24', currentStamps: 7, cyclesCompleted: 1, lastVisitDate: '2026-12-14', status: 'In Progress' },
  { id: 'MEM-4016', customerId: 'CUS-3007', programId: 'PRG-2003', enrollmentDate: '2026-04-25', currentStamps: 8, cyclesCompleted: 0, lastVisitDate: '2026-12-11', status: 'Reward Ready' },
  { id: 'MEM-4017', customerId: 'CUS-3010', programId: 'PRG-2003', enrollmentDate: '2026-06-14', currentStamps: 0, cyclesCompleted: 1, lastVisitDate: '2026-11-28', status: 'Redeemed' },
  { id: 'MEM-4018', customerId: 'CUS-3018', programId: 'PRG-2003', enrollmentDate: '2026-10-02', currentStamps: 4, cyclesCompleted: 0, lastVisitDate: '2026-12-09', status: 'In Progress' },
  { id: 'MEM-4019', customerId: 'CUS-3027', programId: 'PRG-2003', enrollmentDate: '2026-12-06', currentStamps: 2, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },

  // Royal Bakery -> Birthday Cake Club (PRG-2004, req: 6)
  { id: 'MEM-4020', customerId: 'CUS-3007', programId: 'PRG-2004', enrollmentDate: '2026-05-10', currentStamps: 4, cyclesCompleted: 0, lastVisitDate: '2026-10-14', status: 'In Progress' },
  { id: 'MEM-4021', customerId: 'CUS-3014', programId: 'PRG-2004', enrollmentDate: '2026-08-12', currentStamps: 0, cyclesCompleted: 1, lastVisitDate: '2026-11-05', status: 'Redeemed' },

  // Fresh Juice Corner -> Juice Rewards (PRG-2005, req: 7)
  { id: 'MEM-4022', customerId: 'CUS-3006', programId: 'PRG-2005', enrollmentDate: '2026-04-08', currentStamps: 7, cyclesCompleted: 1, lastVisitDate: '2026-12-15', status: 'Reward Ready' },
  { id: 'MEM-4023', customerId: 'CUS-3009', programId: 'PRG-2005', enrollmentDate: '2026-05-29', currentStamps: 5, cyclesCompleted: 0, lastVisitDate: '2026-12-12', status: 'In Progress' },
  { id: 'MEM-4024', customerId: 'CUS-3015', programId: 'PRG-2005', enrollmentDate: '2026-08-22', currentStamps: 2, cyclesCompleted: 1, lastVisitDate: '2026-12-08', status: 'In Progress' },
  { id: 'MEM-4025', customerId: 'CUS-3028', programId: 'PRG-2005', enrollmentDate: '2026-12-09', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-14', status: 'In Progress' },

  // XYZ Pizza -> Pizza Rewards (PRG-2006, req: 8)
  { id: 'MEM-4026', customerId: 'CUS-3005', programId: 'PRG-2006', enrollmentDate: '2026-04-15', currentStamps: 6, cyclesCompleted: 1, lastVisitDate: '2026-12-13', status: 'In Progress' },
  { id: 'MEM-4027', customerId: 'CUS-3011', programId: 'PRG-2006', enrollmentDate: '2026-07-05', currentStamps: 0, cyclesCompleted: 1, lastVisitDate: '2026-11-22', status: 'Redeemed' },
  { id: 'MEM-4028', customerId: 'CUS-3017', programId: 'PRG-2006', enrollmentDate: '2026-09-18', currentStamps: 5, cyclesCompleted: 0, lastVisitDate: '2026-12-10', status: 'In Progress' },
  { id: 'MEM-4029', customerId: 'CUS-3029', programId: 'PRG-2006', enrollmentDate: '2026-12-11', currentStamps: 2, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },

  // XYZ Pizza -> Garlic Bread Bonus (PRG-2007, req: 4)
  { id: 'MEM-4030', customerId: 'CUS-3002', programId: 'PRG-2007', enrollmentDate: '2026-07-21', currentStamps: 4, cyclesCompleted: 1, lastVisitDate: '2026-12-14', status: 'Reward Ready' },
  { id: 'MEM-4031', customerId: 'CUS-3014', programId: 'PRG-2007', enrollmentDate: '2026-08-15', currentStamps: 3, cyclesCompleted: 1, lastVisitDate: '2026-12-07', status: 'In Progress' },
  { id: 'MEM-4032', customerId: 'CUS-3020', programId: 'PRG-2007', enrollmentDate: '2026-10-27', currentStamps: 0, cyclesCompleted: 1, lastVisitDate: '2026-12-01', status: 'Redeemed' },

  // The Burger House -> Burger Stamp Card (PRG-2008, req: 6)
  { id: 'MEM-4033', customerId: 'CUS-3005', programId: 'PRG-2008', enrollmentDate: '2026-05-25', currentStamps: 5, cyclesCompleted: 1, lastVisitDate: '2026-12-14', status: 'In Progress' },
  { id: 'MEM-4034', customerId: 'CUS-3012', programId: 'PRG-2008', enrollmentDate: '2026-07-15', currentStamps: 6, cyclesCompleted: 0, lastVisitDate: '2026-12-13', status: 'Reward Ready' },
  { id: 'MEM-4035', customerId: 'CUS-3018', programId: 'PRG-2008', enrollmentDate: '2026-10-04', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-06', status: 'In Progress' },
  { id: 'MEM-4036', customerId: 'CUS-3023', programId: 'PRG-2008', enrollmentDate: '2026-11-20', currentStamps: 4, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },

  // The Burger House -> Combo Upgrade (PRG-2009, req: 5)
  { id: 'MEM-4037', customerId: 'CUS-3012', programId: 'PRG-2009', enrollmentDate: '2026-08-05', currentStamps: 0, cyclesCompleted: 2, lastVisitDate: '2026-12-02', status: 'Redeemed' },
  { id: 'MEM-4038', customerId: 'CUS-3024', programId: 'PRG-2009', enrollmentDate: '2026-11-27', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-11', status: 'In Progress' },

  // Green Leaf Restaurant -> Thali Loyalty (PRG-2010, req: 10)
  { id: 'MEM-4039', customerId: 'CUS-3008', programId: 'PRG-2010', enrollmentDate: '2026-07-01', currentStamps: 9, cyclesCompleted: 1, lastVisitDate: '2026-12-15', status: 'In Progress' },
  { id: 'MEM-4040', customerId: 'CUS-3010', programId: 'PRG-2010', enrollmentDate: '2026-07-09', currentStamps: 10, cyclesCompleted: 0, lastVisitDate: '2026-12-12', status: 'Reward Ready' },
  { id: 'MEM-4041', customerId: 'CUS-3026', programId: 'PRG-2010', enrollmentDate: '2026-12-04', currentStamps: 4, cyclesCompleted: 0, lastVisitDate: '2026-12-14', status: 'In Progress' },

  // Green Leaf Restaurant -> Family Dinner Perks (PRG-2011, req: 5)
  { id: 'MEM-4042', customerId: 'CUS-3008', programId: 'PRG-2011', enrollmentDate: '2026-09-12', currentStamps: 4, cyclesCompleted: 1, lastVisitDate: '2026-12-13', status: 'In Progress' },
  { id: 'MEM-4043', customerId: 'CUS-3022', programId: 'PRG-2011', enrollmentDate: '2026-11-12', currentStamps: 0, cyclesCompleted: 1, lastVisitDate: '2026-12-08', status: 'Redeemed' },

  // City Food Stall -> Chaat Stamp Pass (PRG-2012, req: 6)
  { id: 'MEM-4044', customerId: 'CUS-3013', programId: 'PRG-2012', enrollmentDate: '2026-07-28', currentStamps: 2, cyclesCompleted: 0, lastVisitDate: '2026-09-18', status: 'In Progress' },
  { id: 'MEM-4045', customerId: 'CUS-3019', programId: 'PRG-2012', enrollmentDate: '2026-10-09', currentStamps: 5, cyclesCompleted: 0, lastVisitDate: '2026-11-12', status: 'In Progress' },

  // Sweet Corner -> Mithai Box Rewards (PRG-2013, req: 8)
  { id: 'MEM-4046', customerId: 'CUS-3003', programId: 'PRG-2013', enrollmentDate: '2026-08-24', currentStamps: 6, cyclesCompleted: 0, lastVisitDate: '2026-12-10', status: 'In Progress' },
  { id: 'MEM-4047', customerId: 'CUS-3016', programId: 'PRG-2013', enrollmentDate: '2026-09-07', currentStamps: 8, cyclesCompleted: 0, lastVisitDate: '2026-12-14', status: 'Reward Ready' },
  { id: 'MEM-4048', customerId: 'CUS-3023', programId: 'PRG-2013', enrollmentDate: '2026-11-21', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-11', status: 'In Progress' },

  // Sweet Corner -> Gulab Jamun Treat (PRG-2014, req: 4)
  { id: 'MEM-4049', customerId: 'CUS-3004', programId: 'PRG-2014', enrollmentDate: '2026-10-08', currentStamps: 4, cyclesCompleted: 1, lastVisitDate: '2026-12-15', status: 'Reward Ready' },
  { id: 'MEM-4050', customerId: 'CUS-3027', programId: 'PRG-2014', enrollmentDate: '2026-12-07', currentStamps: 2, cyclesCompleted: 0, lastVisitDate: '2026-12-14', status: 'In Progress' },

  // Brew & Bean -> Espresso Club (PRG-2015, req: 9)
  { id: 'MEM-4051', customerId: 'CUS-3014', programId: 'PRG-2015', enrollmentDate: '2026-10-03', currentStamps: 7, cyclesCompleted: 0, lastVisitDate: '2026-12-13', status: 'In Progress' },
  { id: 'MEM-4052', customerId: 'CUS-3015', programId: 'PRG-2015', enrollmentDate: '2026-10-10', currentStamps: 9, cyclesCompleted: 0, lastVisitDate: '2026-12-14', status: 'Reward Ready' },
  { id: 'MEM-4053', customerId: 'CUS-3021', programId: 'PRG-2015', enrollmentDate: '2026-11-04', currentStamps: 4, cyclesCompleted: 0, lastVisitDate: '2026-12-11', status: 'In Progress' },
  { id: 'MEM-4054', customerId: 'CUS-3030', programId: 'PRG-2015', enrollmentDate: '2026-12-12', currentStamps: 2, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },

  // Spice Garden -> Biryani Lovers (PRG-2016, req: 7)
  { id: 'MEM-4055', customerId: 'CUS-3025', programId: 'PRG-2016', enrollmentDate: '2026-11-30', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-04', status: 'In Progress' },
  { id: 'MEM-4056', customerId: 'CUS-3032', programId: 'PRG-2016', enrollmentDate: '2026-12-15', currentStamps: 1, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },

  // Chai Sutta Point -> Kulhad Chai Card (PRG-2017, req: 10)
  { id: 'MEM-4057', customerId: 'CUS-3017', programId: 'PRG-2017', enrollmentDate: '2026-11-27', currentStamps: 6, cyclesCompleted: 0, lastVisitDate: '2026-12-14', status: 'In Progress' },
  { id: 'MEM-4058', customerId: 'CUS-3019', programId: 'PRG-2017', enrollmentDate: '2026-11-29', currentStamps: 8, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },
  { id: 'MEM-4059', customerId: 'CUS-3021', programId: 'PRG-2017', enrollmentDate: '2026-12-01', currentStamps: 10, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'Reward Ready' },
  { id: 'MEM-4060', customerId: 'CUS-3028', programId: 'PRG-2017', enrollmentDate: '2026-12-10', currentStamps: 3, cyclesCompleted: 0, lastVisitDate: '2026-12-13', status: 'In Progress' },
  { id: 'MEM-4061', customerId: 'CUS-3031', programId: 'PRG-2017', enrollmentDate: '2026-12-14', currentStamps: 2, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },

  // Bombay Waffle Co. -> Waffle Mania (PRG-2018, req: 6)
  { id: 'MEM-4062', customerId: 'CUS-3006', programId: 'PRG-2018', enrollmentDate: '2026-12-10', currentStamps: 4, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },
  { id: 'MEM-4063', customerId: 'CUS-3020', programId: 'PRG-2018', enrollmentDate: '2026-12-11', currentStamps: 6, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'Reward Ready' },
  { id: 'MEM-4064', customerId: 'CUS-3024', programId: 'PRG-2018', enrollmentDate: '2026-12-12', currentStamps: 2, cyclesCompleted: 0, lastVisitDate: '2026-12-14', status: 'In Progress' },
  { id: 'MEM-4065', customerId: 'CUS-3031', programId: 'PRG-2018', enrollmentDate: '2026-12-14', currentStamps: 1, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },
  { id: 'MEM-4066', customerId: 'CUS-3032', programId: 'PRG-2018', enrollmentDate: '2026-12-15', currentStamps: 1, cyclesCompleted: 0, lastVisitDate: '2026-12-15', status: 'In Progress' },
];

// Deterministic builder for memberships, stamp transactions, and reward redemptions
export function buildRelationalSeedData() {
  const programMap = Object.fromEntries(INITIAL_PROGRAMS.map((p) => [p.id, p]));
  const shopMap = Object.fromEntries(INITIAL_SHOPS.map((s) => [s.id, s]));

  const memberships = [];
  const stampTransactions = [];
  const rewardRedemptions = [];

  let txnCounter = 50001;
  let redCounter = 60001;

  const visitNotes = [
    'Counter QR scan visit',
    'Morning order stamp',
    'Dine-in bill stamp',
    'Takeaway order stamp',
    'Weekend visit stamp',
  ];

  MEMBERSHIP_SPECS.forEach((spec, idx) => {
    const program = programMap[spec.programId];
    const shop = shopMap[program.shopId];
    const totalStampsEarned = spec.cyclesCompleted * program.requiredStamps + spec.currentStamps;

    // Distribute visits evenly between enrollmentDate and lastVisitDate
    const startMs = new Date(`${spec.enrollmentDate}T00:00:00`).getTime();
    const endMs = new Date(`${spec.lastVisitDate}T00:00:00`).getTime();
    const spanDays = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));

    for (let v = 0; v < totalStampsEarned; v++) {
      const offsetDays =
        totalStampsEarned === 1
          ? spanDays
          : Math.round((v / (totalStampsEarned - 1)) * spanDays);
      const txDate = v === totalStampsEarned - 1 ? spec.lastVisitDate : addDays(spec.enrollmentDate, offsetDays);
      const hour = 9 + ((idx + v * 3) % 12);
      const minute = (v * 17 + idx * 7) % 60;
      const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;

      stampTransactions.push({
        id: `TXN-${txnCounter++}`,
        membershipId: spec.id,
        customerId: spec.customerId,
        shopId: shop.id,
        programId: program.id,
        stampsIssued: 1,
        date: txDate,
        timestamp: `${txDate}T${timeStr}`,
        note: visitNotes[(idx + v) % visitNotes.length],
        issuedBy: shop.ownerName,
      });

      // If a full cycle was completed and redeemed during history
      const stampNumber = v + 1;
      if (
        spec.cyclesCompleted > 0 &&
        stampNumber % program.requiredStamps === 0 &&
        stampNumber <= spec.cyclesCompleted * program.requiredStamps
      ) {
        const redHour = Math.min(22, hour + 1);
        rewardRedemptions.push({
          id: `RED-${redCounter++}`,
          membershipId: spec.id,
          customerId: spec.customerId,
          shopId: shop.id,
          programId: program.id,
          rewardName: program.rewardName,
          rewardType: program.rewardType,
          stampsUsed: program.requiredStamps,
          date: txDate,
          timestamp: `${txDate}T${String(redHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`,
          verifiedBy: shop.ownerName,
        });
      }
    }

    memberships.push({
      id: spec.id,
      customerId: spec.customerId,
      shopId: shop.id,
      programId: program.id,
      enrollmentDate: spec.enrollmentDate,
      currentStamps: spec.currentStamps,
      totalVisits: totalStampsEarned,
      lastVisitDate: spec.lastVisitDate,
      rewardStatus: spec.status,
      isActive: shop.status === 'Active' && program.status === 'Active',
    });
  });

  // Sort transactions and redemptions chronologically descending by default
  stampTransactions.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  rewardRedemptions.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const enrichedShops = INITIAL_SHOPS.map((shop) => {
    const extra = SHOP_PROFILE_DEFAULTS[shop.id] || {};
    const slug = shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
    return {
      ...shop,
      city: extra.city || shop.address.split(',').slice(-2, -1)[0]?.trim() || 'Mumbai',
      description:
        extra.description ||
        `${shop.name} brings handcrafted quality and rewarding experiences to loyal guests through Once More.`,
      openingHours: extra.openingHours || '08:30 AM – 10:30 PM',
      websiteUrl: extra.websiteUrl || `https://www.${slug}.in`,
      googleReviewUrl: extra.googleReviewUrl || `https://g.page/r/${slug}/review`,
      instagramUrl: extra.instagramUrl || `https://instagram.com/${slug}`,
      facebookUrl: extra.facebookUrl || `https://facebook.com/${slug}`,
      logoUrl: extra.logoUrl || '',
      coverImageUrl: extra.coverImageUrl || '',
    };
  });

  const enrichedPrograms = INITIAL_PROGRAMS.map((prog, index) => {
    const themeKeys = Object.keys(WALLET_CARD_THEMES);
    const defaultThemeKey =
      prog.id === 'PRG-2001'
        ? 'coffee-brown'
        : prog.id === 'PRG-2002'
        ? 'sunset-gradient'
        : prog.id === 'PRG-2003'
        ? 'elegant-gold'
        : prog.id === 'PRG-2005'
        ? 'fresh-green'
        : themeKeys[index % themeKeys.length];
    const theme = WALLET_CARD_THEMES[defaultThemeKey];

    return {
      ...prog,
      rewardTitle: prog.rewardName,
      rewardDescription: `Redeem ${prog.rewardName} once you complete ${prog.requiredStamps} verified stamps.`,
      rewardValue: prog.rewardType.includes('Percentage')
        ? prog.rewardName.match(/\d+%/)?.[0] || '20%'
        : prog.rewardType.includes('Flat')
        ? prog.rewardName.match(/₹\d+/)?.[0] || '₹200'
        : '1 Free Item',
      minPurchaseAmount: index % 2 === 0 ? 150 : 250,
      earningRules: 'Earn 1 stamp per eligible visit at the billing counter.',
      programImageUrl: '',
      cardDesign: {
        cardTitle: `${prog.name} Pass`,
        themeKey: defaultThemeKey,
        bgColor: theme.bgColor,
        gradientEnd: theme.gradientEnd,
        useGradient: theme.useGradient,
        primaryTextColor: theme.primaryTextColor,
        secondaryTextColor: theme.secondaryTextColor,
        borderStyle: theme.borderStyle,
        cornerRadius: 'rounded-2xl',
        fontStyle: 'modern',
        stampIcon: prog.name.toLowerCase().includes('coffee') || prog.name.toLowerCase().includes('chai')
          ? 'coffee'
          : prog.name.toLowerCase().includes('pizza') || prog.name.toLowerCase().includes('burger')
          ? 'award'
          : 'stamp',
        stampActiveColor: theme.stampActiveColor,
        stampInactiveColor: theme.stampInactiveColor,
        bgImageUrl: '',
      },
    };
  });

  return {
    shops: enrichedShops,
    programs: enrichedPrograms,
    customers: INITIAL_CUSTOMERS,
    memberships,
    stampTransactions,
    rewardRedemptions,
    stampRequests: INITIAL_STAMP_REQUESTS,
    rewardRequests: INITIAL_REWARD_REQUESTS,
    referenceToday: REFERENCE_TODAY,
  };
}

export const WALLET_CARD_THEMES = {
  'coffee-brown': {
    label: 'Coffee Brown',
    bgColor: '#3E2723',
    gradientEnd: '#6D4C41',
    useGradient: true,
    primaryTextColor: '#FFFFFF',
    secondaryTextColor: '#EFEBE9',
    borderStyle: 'none',
    stampActiveColor: '#F75D3E',
    stampInactiveColor: 'rgba(255,255,255,0.16)',
  },
  'modern-black': {
    label: 'Modern Black',
    bgColor: '#111317',
    gradientEnd: '#272A34',
    useGradient: true,
    primaryTextColor: '#FFFFFF',
    secondaryTextColor: '#9CA3AF',
    borderStyle: 'solid',
    stampActiveColor: '#F75D3E',
    stampInactiveColor: 'rgba(255,255,255,0.14)',
  },
  'fresh-green': {
    label: 'Fresh Green',
    bgColor: '#064E3B',
    gradientEnd: '#059669',
    useGradient: true,
    primaryTextColor: '#FFFFFF',
    secondaryTextColor: '#D1FAE5',
    borderStyle: 'none',
    stampActiveColor: '#34D399',
    stampInactiveColor: 'rgba(255,255,255,0.18)',
  },
  'elegant-gold': {
    label: 'Elegant Gold',
    bgColor: '#1C1917',
    gradientEnd: '#44403C',
    useGradient: true,
    primaryTextColor: '#FEF3C7',
    secondaryTextColor: '#D6D3D1',
    borderStyle: 'glow',
    stampActiveColor: '#F59E0B',
    stampInactiveColor: 'rgba(254,243,199,0.14)',
  },
  'minimal-white': {
    label: 'Minimal White',
    bgColor: '#FFFFFF',
    gradientEnd: '#F3F4F6',
    useGradient: true,
    primaryTextColor: '#111317',
    secondaryTextColor: '#6B7280',
    borderStyle: 'solid',
    stampActiveColor: '#F75D3E',
    stampInactiveColor: '#F1F3F6',
  },
  'sunset-gradient': {
    label: 'Sunset Gradient',
    bgColor: '#F75D3E',
    gradientEnd: '#FB923C',
    useGradient: true,
    primaryTextColor: '#FFFFFF',
    secondaryTextColor: '#FFF7ED',
    borderStyle: 'none',
    stampActiveColor: '#111317',
    stampInactiveColor: 'rgba(255,255,255,0.24)',
  },
};

const SHOP_PROFILE_DEFAULTS = {
  'SHP-1001': {
    city: 'Ahmedabad',
    description:
      'Neighborhood specialty coffee bar serving single-origin pour-overs, cold brews, and freshly baked croissants in Navrangpura.',
    openingHours: '08:00 AM – 11:00 PM',
    websiteUrl: 'https://www.abccafe.in',
    googleReviewUrl: 'https://g.page/r/abccafe-ahmedabad/review',
    instagramUrl: 'https://instagram.com/abccafe.in',
    facebookUrl: 'https://facebook.com/abccafe.ahmedabad',
  },
  'SHP-1002': {
    city: 'Pune',
    description:
      'Artisan sourdough, French patisserie, and celebration cakes crafted daily using local dairy and stone-ground flour.',
    openingHours: '07:30 AM – 10:00 PM',
    websiteUrl: 'https://www.royalbakery.in',
    googleReviewUrl: 'https://g.page/r/royalbakery-pune/review',
    instagramUrl: 'https://instagram.com/royalbakery.pune',
    facebookUrl: 'https://facebook.com/royalbakerypune',
  },
  'SHP-1003': {
    city: 'Bengaluru',
    description:
      '100% cold-pressed fruit juices, immunity shots, and smoothie bowls with zero added sugar.',
    openingHours: '07:00 AM – 09:30 PM',
  },
  'SHP-1004': {
    city: 'New Delhi',
    description:
      'Wood-fired Neapolitan pizzas, hand-tossed sourdough crusts, and house-made dips in Connaught Place.',
    openingHours: '11:00 AM – 11:30 PM',
  },
};

export const INITIAL_STAMP_REQUESTS = [
  {
    id: 'SRQ-7001',
    shopId: 'SHP-1001',
    programId: 'PRG-2001',
    customerId: 'CUS-3001',
    membershipId: 'MEM-4001',
    stampsRequested: 1,
    billAmount: 320,
    note: 'Iced Latte + Butter Croissant (Counter #2)',
    requestedAt: '2026-12-15T14:25:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'SRQ-7002',
    shopId: 'SHP-1001',
    programId: 'PRG-2001',
    customerId: 'CUS-3003',
    membershipId: 'MEM-4005',
    stampsRequested: 1,
    billAmount: 240,
    note: 'Hazelnut Cappuccino dine-in order',
    requestedAt: '2026-12-15T13:50:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'SRQ-7003',
    shopId: 'SHP-1001',
    programId: 'PRG-2002',
    customerId: 'CUS-3004',
    membershipId: 'MEM-4012',
    stampsRequested: 1,
    billAmount: 580,
    note: 'Cold brew & sandwich combo',
    requestedAt: '2026-12-15T12:15:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'SRQ-7004',
    shopId: 'SHP-1001',
    programId: 'PRG-2002',
    customerId: 'CUS-3020',
    membershipId: 'MEM-4014',
    stampsRequested: 1,
    billAmount: 410,
    note: 'Takeaway order #418',
    requestedAt: '2026-12-15T10:40:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'SRQ-7005',
    shopId: 'SHP-1001',
    programId: 'PRG-2001',
    customerId: 'CUS-3026',
    membershipId: 'MEM-4010',
    stampsRequested: 1,
    billAmount: 210,
    note: 'Morning Espresso visit',
    requestedAt: '2026-12-15T09:15:00',
    status: 'Approved',
    processedAt: '2026-12-15T09:18:00',
  },
  {
    id: 'SRQ-7006',
    shopId: 'SHP-1002',
    programId: 'PRG-2003',
    customerId: 'CUS-3003',
    membershipId: 'MEM-4015',
    stampsRequested: 1,
    billAmount: 450,
    note: 'Almond Croissant & Berry Tart',
    requestedAt: '2026-12-15T14:10:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'SRQ-7007',
    shopId: 'SHP-1002',
    programId: 'PRG-2003',
    customerId: 'CUS-3018',
    membershipId: 'MEM-4018',
    stampsRequested: 1,
    billAmount: 290,
    note: 'Sourdough loaf + pastry',
    requestedAt: '2026-12-15T11:30:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'SRQ-7008',
    shopId: 'SHP-1003',
    programId: 'PRG-2005',
    customerId: 'CUS-3001',
    membershipId: 'MEM-4003',
    stampsRequested: 1,
    billAmount: 180,
    note: 'ABC Detox Cold-Pressed Juice',
    requestedAt: '2026-12-15T13:05:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'SRQ-7009',
    shopId: 'SHP-1004',
    programId: 'PRG-2006',
    customerId: 'CUS-3005',
    membershipId: 'MEM-4026',
    stampsRequested: 1,
    billAmount: 790,
    note: 'Margherita & Truffle Mushroom Pizza',
    requestedAt: '2026-12-15T13:45:00',
    status: 'Pending',
    processedAt: null,
  },
];

export const INITIAL_REWARD_REQUESTS = [
  {
    id: 'RRQ-8001',
    shopId: 'SHP-1001',
    programId: 'PRG-2001',
    customerId: 'CUS-3002',
    membershipId: 'MEM-4004',
    rewardTitle: '1 Free Coffee',
    requestedAt: '2026-12-15T14:05:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'RRQ-8002',
    shopId: 'SHP-1001',
    programId: 'PRG-2002',
    customerId: 'CUS-3002',
    membershipId: 'MEM-4011',
    rewardTitle: '20% Discount',
    requestedAt: '2026-12-15T12:40:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'RRQ-8003',
    shopId: 'SHP-1001',
    programId: 'PRG-2001',
    customerId: 'CUS-3005',
    membershipId: 'MEM-4007',
    rewardTitle: '1 Free Coffee',
    requestedAt: '2026-12-04T16:10:00',
    status: 'Redeemed',
    processedAt: '2026-12-04T16:12:00',
  },
  {
    id: 'RRQ-8004',
    shopId: 'SHP-1002',
    programId: 'PRG-2003',
    customerId: 'CUS-3007',
    membershipId: 'MEM-4016',
    rewardTitle: '1 Free Artisan Pastry',
    requestedAt: '2026-12-15T13:20:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'RRQ-8005',
    shopId: 'SHP-1003',
    programId: 'PRG-2005',
    customerId: 'CUS-3006',
    membershipId: 'MEM-4022',
    rewardTitle: 'Free Juice',
    requestedAt: '2026-12-15T11:50:00',
    status: 'Pending',
    processedAt: null,
  },
  {
    id: 'RRQ-8006',
    shopId: 'SHP-1004',
    programId: 'PRG-2006',
    customerId: 'CUS-3001',
    membershipId: 'MEM-4002',
    rewardTitle: '20% Discount',
    requestedAt: '2026-12-15T14:00:00',
    status: 'Pending',
    processedAt: null,
  },
];
