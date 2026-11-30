export interface LocalityDef {
  name: string;
  pinCode: string;
  lat: number;
  lng: number;
}

export interface CityDef {
  city: string;
  state: string;
  tier: 1 | 2 | 3;
  localities: LocalityDef[];
}

export const ALL_INDIA_CITIES: CityDef[] = [
  // 1. Karnataka (Existing + New Cities)
  {
    city: 'Bengaluru',
    state: 'Karnataka',
    tier: 1,
    localities: [
      { name: 'Whitefield', pinCode: '560066', lat: 12.9698, lng: 77.7499 },
      { name: 'Sarjapur Road', pinCode: '560035', lat: 12.9105, lng: 77.683 },
      { name: 'Electronic City', pinCode: '560100', lat: 12.8452, lng: 77.6602 },
      { name: 'HSR Layout', pinCode: '560102', lat: 12.9121, lng: 77.6446 },
      { name: 'Koramangala', pinCode: '560034', lat: 12.9352, lng: 77.6245 },
      { name: 'Indiranagar', pinCode: '560038', lat: 12.9784, lng: 77.6408 },
      { name: 'Hebbal', pinCode: '560024', lat: 13.0358, lng: 77.597 },
      { name: 'Yelahanka', pinCode: '560064', lat: 13.1007, lng: 77.5963 },
      { name: 'Jayanagar', pinCode: '560041', lat: 12.9308, lng: 77.5838 },
      { name: 'JP Nagar', pinCode: '560078', lat: 12.9063, lng: 77.5857 },
      { name: 'Banashankari', pinCode: '560085', lat: 12.9255, lng: 77.5468 },
      { name: 'Rajajinagar', pinCode: '560010', lat: 12.9982, lng: 77.553 },
    ],
  },
  {
    city: 'Mysuru',
    state: 'Karnataka',
    tier: 2,
    localities: [
      { name: 'Gokulam', pinCode: '570002', lat: 12.3312, lng: 76.6267 },
      { name: 'Vijayanagar', pinCode: '570017', lat: 12.3421, lng: 76.6025 },
      { name: 'Kuvempunagar', pinCode: '570023', lat: 12.2854, lng: 76.6231 },
      { name: 'Jayalakshmipuram', pinCode: '570012', lat: 12.3214, lng: 76.6341 },
    ],
  },
  {
    city: 'Mangaluru',
    state: 'Karnataka',
    tier: 2,
    localities: [
      { name: 'Kodialbail', pinCode: '575003', lat: 12.8752, lng: 74.8421 },
      { name: 'Kadri', pinCode: '575002', lat: 12.8785, lng: 74.8611 },
      { name: 'Bejai', pinCode: '575004', lat: 12.8872, lng: 74.8495 },
      { name: 'Surathkal', pinCode: '575014', lat: 12.9812, lng: 74.7981 },
    ],
  },
  {
    city: 'Hubballi',
    state: 'Karnataka',
    tier: 3,
    localities: [
      { name: 'Vidyanagar', pinCode: '580021', lat: 15.3647, lng: 75.124 },
      { name: 'Keshwapur', pinCode: '580023', lat: 15.3721, lng: 75.1412 },
      { name: 'Gokul Road', pinCode: '580030', lat: 15.3589, lng: 75.1054 },
    ],
  },

  // 2. Telangana (Existing + New Cities)
  {
    city: 'Hyderabad',
    state: 'Telangana',
    tier: 1,
    localities: [
      { name: 'Gachibowli', pinCode: '500032', lat: 17.4401, lng: 78.3489 },
      { name: 'Kondapur', pinCode: '500084', lat: 17.4699, lng: 78.3578 },
      { name: 'Miyapur', pinCode: '500049', lat: 17.4968, lng: 78.3614 },
      { name: 'Kukatpally', pinCode: '500072', lat: 17.4849, lng: 78.4138 },
      { name: 'Madhapur', pinCode: '500081', lat: 17.4483, lng: 78.3915 },
      { name: 'Manikonda', pinCode: '500089', lat: 17.4024, lng: 78.3842 },
      { name: 'Nallagandla', pinCode: '500019', lat: 17.4722, lng: 78.3188 },
      { name: 'Uppal', pinCode: '500039', lat: 17.4018, lng: 78.5602 },
    ],
  },
  {
    city: 'Warangal',
    state: 'Telangana',
    tier: 3,
    localities: [
      { name: 'Hanamkonda', pinCode: '506001', lat: 18.0125, lng: 79.5621 },
      { name: 'Kazipet', pinCode: '506003', lat: 17.9812, lng: 79.5214 },
      { name: 'Subedari', pinCode: '506010', lat: 18.0041, lng: 79.5512 },
    ],
  },
  {
    city: 'Nizamabad',
    state: 'Telangana',
    tier: 3,
    localities: [
      { name: 'Khaleelwadi', pinCode: '503001', lat: 18.6721, lng: 78.0954 },
      { name: 'Subhashnagar', pinCode: '503002', lat: 18.6812, lng: 78.1021 },
    ],
  },

  // 3. Maharashtra (Existing + New Cities)
  {
    city: 'Pune',
    state: 'Maharashtra',
    tier: 1,
    localities: [
      { name: 'Hinjawadi', pinCode: '411057', lat: 18.5913, lng: 73.7389 },
      { name: 'Wakad', pinCode: '411057', lat: 18.5987, lng: 73.7661 },
      { name: 'Baner', pinCode: '411045', lat: 18.559, lng: 73.7868 },
      { name: 'Kharadi', pinCode: '411014', lat: 18.5514, lng: 73.9348 },
      { name: 'Hadapsar', pinCode: '411028', lat: 18.5089, lng: 73.9259 },
      { name: 'Viman Nagar', pinCode: '411014', lat: 18.5679, lng: 73.9143 },
      { name: 'Kothrud', pinCode: '411038', lat: 18.5074, lng: 73.8077 },
      { name: 'Bavdhan', pinCode: '411021', lat: 18.5146, lng: 73.7712 },
    ],
  },
  {
    city: 'Mumbai',
    state: 'Maharashtra',
    tier: 1,
    localities: [
      { name: 'Bandra West', pinCode: '400050', lat: 19.0596, lng: 72.8295 },
      { name: 'Andheri West', pinCode: '400058', lat: 19.1363, lng: 72.8277 },
      { name: 'Powai', pinCode: '400076', lat: 19.1176, lng: 72.906 },
      { name: 'Juhu', pinCode: '400049', lat: 19.1075, lng: 72.8263 },
      { name: 'Worli', pinCode: '400018', lat: 19.0166, lng: 72.8169 },
      { name: 'Borivali West', pinCode: '400092', lat: 19.2307, lng: 72.8567 },
    ],
  },
  {
    city: 'Nagpur',
    state: 'Maharashtra',
    tier: 2,
    localities: [
      { name: 'Dharampeth', pinCode: '440010', lat: 21.1412, lng: 79.0621 },
      { name: 'Manish Nagar', pinCode: '440015', lat: 21.0921, lng: 79.0814 },
      { name: 'Civil Lines', pinCode: '440001', lat: 21.1542, lng: 79.0712 },
    ],
  },
  {
    city: 'Nashik',
    state: 'Maharashtra',
    tier: 2,
    localities: [
      { name: 'College Road', pinCode: '422005', lat: 20.0121, lng: 73.7654 },
      { name: 'Indira Nagar', pinCode: '422009', lat: 19.9687, lng: 73.7721 },
      { name: 'Gangapur Road', pinCode: '422013', lat: 20.0245, lng: 73.7512 },
    ],
  },

  // 4. Andhra Pradesh
  {
    city: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    tier: 2,
    localities: [
      { name: 'Madhurawada', pinCode: '530041', lat: 17.8124, lng: 83.3512 },
      { name: 'MVP Colony', pinCode: '530017', lat: 17.7412, lng: 83.3341 },
      { name: 'Gajuwaka', pinCode: '530026', lat: 17.6912, lng: 83.2145 },
      { name: 'Seethammadhara', pinCode: '530013', lat: 17.7512, lng: 83.3142 },
    ],
  },
  {
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    tier: 2,
    localities: [
      { name: 'Benz Circle', pinCode: '520010', lat: 16.4981, lng: 80.6542 },
      { name: 'Auto Nagar', pinCode: '520007', lat: 16.5021, lng: 80.6712 },
      { name: 'Moghalrajpuram', pinCode: '520010', lat: 16.5121, lng: 80.6421 },
    ],
  },
  {
    city: 'Guntur',
    state: 'Andhra Pradesh',
    tier: 3,
    localities: [
      { name: 'Brodipet', pinCode: '522002', lat: 16.3121, lng: 80.4412 },
      { name: 'Arundelpet', pinCode: '522002', lat: 16.3081, lng: 80.4354 },
    ],
  },

  // 5. Arunachal Pradesh
  {
    city: 'Itanagar',
    state: 'Arunachal Pradesh',
    tier: 3,
    localities: [
      { name: 'Ganga Market', pinCode: '791111', lat: 27.0981, lng: 93.6184 },
      { name: 'Cona', pinCode: '791111', lat: 27.1042, lng: 93.6291 },
      { name: 'Zero Point', pinCode: '791111', lat: 27.0871, lng: 93.6054 },
    ],
  },
  {
    city: 'Naharlagun',
    state: 'Arunachal Pradesh',
    tier: 3,
    localities: [
      { name: 'Model Village', pinCode: '791110', lat: 27.1121, lng: 93.6984 },
      { name: 'Barapani', pinCode: '791110', lat: 27.1081, lng: 93.7051 },
    ],
  },

  // 6. Assam
  {
    city: 'Guwahati',
    state: 'Assam',
    tier: 2,
    localities: [
      { name: 'GS Road', pinCode: '781005', lat: 26.1542, lng: 91.7754 },
      { name: 'Beltola', pinCode: '781028', lat: 26.1281, lng: 91.7912 },
      { name: 'Six Mile', pinCode: '781022', lat: 26.1345, lng: 91.8042 },
      { name: 'Zoo Road', pinCode: '781024', lat: 26.1681, lng: 91.7812 },
    ],
  },
  {
    city: 'Silchar',
    state: 'Assam',
    tier: 3,
    localities: [
      { name: 'Tarapur', pinCode: '788003', lat: 24.8312, lng: 92.7912 },
      { name: 'Meherpur', pinCode: '788015', lat: 24.8142, lng: 92.8054 },
    ],
  },
  {
    city: 'Dibrugarh',
    state: 'Assam',
    tier: 3,
    localities: [
      { name: 'Chowkidinghee', pinCode: '786001', lat: 27.4812, lng: 94.9124 },
      { name: 'Boiragimoth', pinCode: '786003', lat: 27.4721, lng: 94.9254 },
    ],
  },

  // 7. Bihar
  {
    city: 'Patna',
    state: 'Bihar',
    tier: 2,
    localities: [
      { name: 'Bailey Road', pinCode: '800014', lat: 25.6124, lng: 85.0942 },
      { name: 'Boring Road', pinCode: '800001', lat: 25.6181, lng: 85.1154 },
      { name: 'Kankarbagh', pinCode: '800020', lat: 25.5942, lng: 85.1481 },
      { name: 'Danapur', pinCode: '801503', lat: 25.6312, lng: 85.0412 },
    ],
  },
  {
    city: 'Gaya',
    state: 'Bihar',
    tier: 3,
    localities: [
      { name: 'AP Colony', pinCode: '823001', lat: 24.7912, lng: 84.9954 },
      { name: 'Civil Lines', pinCode: '823001', lat: 24.8012, lng: 85.0084 },
    ],
  },
  {
    city: 'Muzaffarpur',
    state: 'Bihar',
    tier: 3,
    localities: [
      { name: 'Mithanpura', pinCode: '842002', lat: 26.1181, lng: 85.3854 },
      { name: 'Brahmpura', pinCode: '842003', lat: 26.1281, lng: 85.3681 },
    ],
  },

  // 8. Chhattisgarh
  {
    city: 'Raipur',
    state: 'Chhattisgarh',
    tier: 2,
    localities: [
      { name: 'Shankar Nagar', pinCode: '492007', lat: 21.2512, lng: 81.6642 },
      { name: 'Devendra Nagar', pinCode: '492004', lat: 21.2614, lng: 81.6481 },
      { name: 'Naya Raipur', pinCode: '492018', lat: 21.1642, lng: 81.7854 },
    ],
  },
  {
    city: 'Bilaspur',
    state: 'Chhattisgarh',
    tier: 3,
    localities: [
      { name: 'Vyapar Vihar', pinCode: '495001', lat: 22.0812, lng: 82.1481 },
      { name: 'Rajkishore Nagar', pinCode: '495006', lat: 22.0942, lng: 82.1642 },
    ],
  },

  // 9. Goa
  {
    city: 'Panaji',
    state: 'Goa',
    tier: 2,
    localities: [
      { name: 'Miramar', pinCode: '403001', lat: 15.4812, lng: 73.8124 },
      { name: 'Fontainhas', pinCode: '403001', lat: 15.4981, lng: 73.8312 },
      { name: 'Dona Paula', pinCode: '403004', lat: 15.4542, lng: 73.8054 },
      { name: 'Caranzalem', pinCode: '403002', lat: 15.4681, lng: 73.8112 },
    ],
  },
  {
    city: 'Margao',
    state: 'Goa',
    tier: 2,
    localities: [
      { name: 'Borda', pinCode: '403601', lat: 15.2842, lng: 73.9654 },
      { name: 'Fatorda', pinCode: '403602', lat: 15.2981, lng: 73.9712 },
      { name: 'Aquem', pinCode: '403601', lat: 15.2712, lng: 73.9781 },
    ],
  },

  // 10. Gujarat
  {
    city: 'Ahmedabad',
    state: 'Gujarat',
    tier: 1,
    localities: [
      { name: 'Bodakdev', pinCode: '380054', lat: 23.0381, lng: 72.5124 },
      { name: 'Satellite', pinCode: '380015', lat: 23.0281, lng: 72.5241 },
      { name: 'Prahlad Nagar', pinCode: '380015', lat: 23.0124, lng: 72.5054 },
      { name: 'Thaltej', pinCode: '380059', lat: 23.0512, lng: 72.5012 },
      { name: 'SG Highway', pinCode: '380060', lat: 23.0681, lng: 72.5154 },
    ],
  },
  {
    city: 'Surat',
    state: 'Gujarat',
    tier: 2,
    localities: [
      { name: 'Vesu', pinCode: '395007', lat: 21.1412, lng: 72.7754 },
      { name: 'Adajan', pinCode: '395009', lat: 21.1981, lng: 72.7912 },
      { name: 'Pal', pinCode: '395009', lat: 21.1854, lng: 72.7681 },
    ],
  },
  {
    city: 'Vadodara',
    state: 'Gujarat',
    tier: 2,
    localities: [
      { name: 'Alkapuri', pinCode: '390007', lat: 22.3124, lng: 73.1754 },
      { name: 'Gotri', pinCode: '390021', lat: 22.3241, lng: 73.1481 },
      { name: 'Vasna Road', pinCode: '390015', lat: 22.2981, lng: 73.1554 },
    ],
  },

  // 11. Haryana
  {
    city: 'Gurugram',
    state: 'Haryana',
    tier: 1,
    localities: [
      { name: 'DLF Phase 5', pinCode: '122009', lat: 28.4481, lng: 77.0981 },
      { name: 'Golf Course Road', pinCode: '122002', lat: 28.4591, lng: 77.1042 },
      { name: 'Sohna Road', pinCode: '122018', lat: 28.4054, lng: 77.0451 },
      { name: 'Sector 57', pinCode: '122003', lat: 28.4214, lng: 77.0812 },
      { name: 'Cyber City', pinCode: '122002', lat: 28.4912, lng: 77.0912 },
    ],
  },
  {
    city: 'Faridabad',
    state: 'Haryana',
    tier: 2,
    localities: [
      { name: 'Sector 15', pinCode: '121007', lat: 28.4121, lng: 77.3214 },
      { name: 'Greenfield Colony', pinCode: '121010', lat: 28.4681, lng: 77.2954 },
      { name: 'Neharpar', pinCode: '121002', lat: 28.4012, lng: 77.3512 },
    ],
  },
  {
    city: 'Panipat',
    state: 'Haryana',
    tier: 3,
    localities: [
      { name: 'Model Town', pinCode: '132103', lat: 29.3881, lng: 76.9681 },
      { name: 'Sector 12', pinCode: '132103', lat: 29.4012, lng: 76.9854 },
    ],
  },

  // 12. Himachal Pradesh
  {
    city: 'Shimla',
    state: 'Himachal Pradesh',
    tier: 3,
    localities: [
      { name: 'Mall Road', pinCode: '171001', lat: 31.1048, lng: 77.1734 },
      { name: 'Chotta Shimla', pinCode: '171002', lat: 31.0942, lng: 77.1854 },
      { name: 'Sanjauli', pinCode: '171006', lat: 31.1081, lng: 77.1954 },
    ],
  },
  {
    city: 'Dharamshala',
    state: 'Himachal Pradesh',
    tier: 3,
    localities: [
      { name: 'McLeod Ganj', pinCode: '176219', lat: 32.2426, lng: 76.3214 },
      { name: 'Kotwali Bazar', pinCode: '176215', lat: 32.2181, lng: 76.3254 },
    ],
  },
  {
    city: 'Manali',
    state: 'Himachal Pradesh',
    tier: 3,
    localities: [
      { name: 'Old Manali', pinCode: '175131', lat: 32.2542, lng: 77.1812 },
      { name: 'Aleo', pinCode: '175131', lat: 32.2381, lng: 77.1942 },
    ],
  },

  // 13. Jharkhand
  {
    city: 'Ranchi',
    state: 'Jharkhand',
    tier: 2,
    localities: [
      { name: 'Kanke Road', pinCode: '834008', lat: 23.3981, lng: 85.3214 },
      { name: 'Morabadi', pinCode: '834008', lat: 23.3854, lng: 85.3341 },
      { name: 'Harmu Housing Colony', pinCode: '834002', lat: 23.3542, lng: 85.3081 },
      { name: 'Doranda', pinCode: '834002', lat: 23.3381, lng: 85.3254 },
    ],
  },
  {
    city: 'Jamshedpur',
    state: 'Jharkhand',
    tier: 2,
    localities: [
      { name: 'Bistupur', pinCode: '831001', lat: 22.7912, lng: 86.1854 },
      { name: 'Sakchi', pinCode: '831001', lat: 22.8054, lng: 86.2012 },
      { name: 'Kadma', pinCode: '831005', lat: 22.7842, lng: 86.1681 },
    ],
  },

  // 14. Kerala
  {
    city: 'Kochi',
    state: 'Kerala',
    tier: 2,
    localities: [
      { name: 'Kakkanad', pinCode: '682030', lat: 10.0159, lng: 76.3419 },
      { name: 'Panampilly Nagar', pinCode: '682036', lat: 9.9612, lng: 76.2954 },
      { name: 'Edappally', pinCode: '682024', lat: 10.0245, lng: 76.3081 },
      { name: 'Marine Drive', pinCode: '682031', lat: 9.9812, lng: 76.2754 },
      { name: 'Aluva', pinCode: '683101', lat: 10.1081, lng: 76.3542 },
    ],
  },
  {
    city: 'Thiruvananthapuram',
    state: 'Kerala',
    tier: 2,
    localities: [
      { name: 'Statue (GPO)', pinCode: '695001', lat: 8.4998, lng: 76.9489 },
      { name: 'Kazhakkoottam', pinCode: '695582', lat: 8.5681, lng: 76.8712 },
      { name: 'Kowdiar', pinCode: '695003', lat: 8.5241, lng: 76.9612 },
      { name: 'Pattom', pinCode: '695004', lat: 8.5181, lng: 76.9421 },
      { name: 'Vellayambalam', pinCode: '695010', lat: 8.5112, lng: 76.9554 },
    ],
  },
  {
    city: 'Kozhikode',
    state: 'Kerala',
    tier: 3,
    localities: [
      { name: 'Palayam', pinCode: '673001', lat: 11.2512, lng: 75.7841 },
      { name: 'Mavoor Road', pinCode: '673004', lat: 11.2612, lng: 75.8012 },
      { name: 'Nadakkavu', pinCode: '673011', lat: 11.2741, lng: 75.7781 },
    ],
  },

  // 15. Madhya Pradesh
  {
    city: 'Indore',
    state: 'Madhya Pradesh',
    tier: 2,
    localities: [
      { name: 'Vijay Nagar', pinCode: '452010', lat: 22.7542, lng: 75.8941 },
      { name: 'AB Bypass Road', pinCode: '452016', lat: 22.7312, lng: 75.9241 },
      { name: 'Palasia', pinCode: '452001', lat: 22.7214, lng: 75.8854 },
      { name: 'Super Corridor', pinCode: '452005', lat: 22.7681, lng: 75.8241 },
    ],
  },
  {
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    tier: 2,
    localities: [
      { name: 'Arera Colony', pinCode: '462016', lat: 23.2142, lng: 77.4354 },
      { name: 'MP Nagar', pinCode: '462011', lat: 23.2312, lng: 77.4381 },
      { name: 'Hoshangabad Road', pinCode: '462026', lat: 23.1854, lng: 77.4612 },
    ],
  },
  {
    city: 'Gwalior',
    state: 'Madhya Pradesh',
    tier: 3,
    localities: [
      { name: 'City Centre', pinCode: '474011', lat: 26.2081, lng: 78.1912 },
      { name: 'Lashkar', pinCode: '474001', lat: 26.2012, lng: 78.1654 },
    ],
  },

  // 16. Manipur
  {
    city: 'Imphal',
    state: 'Manipur',
    tier: 3,
    localities: [
      { name: 'Thangal Bazar', pinCode: '795001', lat: 24.8181, lng: 93.9381 },
      { name: 'Lamphelpat', pinCode: '795004', lat: 24.8291, lng: 93.9184 },
      { name: 'Uripok', pinCode: '795001', lat: 24.8214, lng: 93.9291 },
    ],
  },
  {
    city: 'Thoubal',
    state: 'Manipur',
    tier: 3,
    localities: [
      { name: 'Thoubal Bazar', pinCode: '795138', lat: 24.6412, lng: 93.9981 },
      { name: 'Wangjing', pinCode: '795148', lat: 24.5981, lng: 94.0241 },
    ],
  },

  // 17. Meghalaya
  {
    city: 'Shillong',
    state: 'Meghalaya',
    tier: 3,
    localities: [
      { name: 'Laitumkhrah', pinCode: '793003', lat: 25.5681, lng: 91.8954 },
      { name: 'Police Bazar', pinCode: '793001', lat: 25.5781, lng: 91.8841 },
      { name: 'Mawlai', pinCode: '793008', lat: 25.5981, lng: 91.8712 },
    ],
  },
  {
    city: 'Tura',
    state: 'Meghalaya',
    tier: 3,
    localities: [
      { name: 'Arapetta', pinCode: '794001', lat: 25.5142, lng: 90.2181 },
      { name: 'Hawakhana', pinCode: '794001', lat: 25.5214, lng: 90.2254 },
    ],
  },

  // 18. Mizoram
  {
    city: 'Aizawl',
    state: 'Mizoram',
    tier: 3,
    localities: [
      { name: 'Bawngkawn', pinCode: '796014', lat: 23.7542, lng: 92.7381 },
      { name: 'Zarkawt', pinCode: '796001', lat: 23.7381, lng: 92.7194 },
      { name: 'Khatla', pinCode: '796001', lat: 23.7214, lng: 92.7142 },
    ],
  },
  {
    city: 'Lunglei',
    state: 'Mizoram',
    tier: 3,
    localities: [
      { name: 'Bazar Veng', pinCode: '796701', lat: 22.8854, lng: 92.7481 },
      { name: 'Rahsi Veng', pinCode: '796701', lat: 22.8941, lng: 92.7542 },
    ],
  },

  // 19. Nagaland
  {
    city: 'Kohima',
    state: 'Nagaland',
    tier: 3,
    localities: [
      { name: 'High School Colony', pinCode: '797001', lat: 25.6881, lng: 94.1081 },
      { name: 'PR Hill', pinCode: '797001', lat: 25.6654, lng: 94.1021 },
      { name: 'Midland', pinCode: '797001', lat: 25.6742, lng: 94.1142 },
    ],
  },
  {
    city: 'Dimapur',
    state: 'Nagaland',
    tier: 3,
    localities: [
      { name: 'Circular Road', pinCode: '797112', lat: 25.9081, lng: 93.7281 },
      { name: 'Purana Bazar', pinCode: '797112', lat: 25.9181, lng: 73.7454 },
    ],
  },

  // 20. Odisha
  {
    city: 'Bhubaneswar',
    state: 'Odisha',
    tier: 2,
    localities: [
      { name: 'Patia', pinCode: '751024', lat: 20.3542, lng: 85.8181 },
      { name: 'Jayadev Vihar', pinCode: '751013', lat: 20.3012, lng: 85.8241 },
      { name: 'Khandagiri', pinCode: '751030', lat: 20.2612, lng: 85.7854 },
      { name: 'Saheed Nagar', pinCode: '751007', lat: 20.2881, lng: 85.8451 },
    ],
  },
  {
    city: 'Cuttack',
    state: 'Odisha',
    tier: 3,
    localities: [
      { name: 'CDA Sector 9', pinCode: '753014', lat: 20.4854, lng: 85.8412 },
      { name: 'Badambadi', pinCode: '753012', lat: 20.4612, lng: 85.8812 },
    ],
  },
  {
    city: 'Rourkela',
    state: 'Odisha',
    tier: 3,
    localities: [
      { name: 'Civil Township', pinCode: '769004', lat: 22.2412, lng: 84.8451 },
      { name: 'Chhend Colony', pinCode: '769015', lat: 22.2542, lng: 84.8214 },
    ],
  },

  // 21. Punjab
  {
    city: 'Amritsar',
    state: 'Punjab',
    tier: 2,
    localities: [
      { name: 'Ranjit Avenue', pinCode: '143001', lat: 31.6542, lng: 74.8612 },
      { name: 'Mall Road', pinCode: '143001', lat: 31.6412, lng: 74.8754 },
      { name: 'Majitha Road', pinCode: '143002', lat: 31.6681, lng: 74.8851 },
    ],
  },
  {
    city: 'Ludhiana',
    state: 'Punjab',
    tier: 2,
    localities: [
      { name: 'Sarabha Nagar', pinCode: '141001', lat: 30.8912, lng: 75.8214 },
      { name: 'Model Town', pinCode: '141002', lat: 30.8841, lng: 75.8451 },
      { name: 'Ferozepur Road', pinCode: '141012', lat: 30.9054, lng: 75.7954 },
    ],
  },
  {
    city: 'Jalandhar',
    state: 'Punjab',
    tier: 2,
    localities: [
      { name: 'Model Town', pinCode: '144003', lat: 31.3121, lng: 75.5781 },
      { name: 'Urban Estate Phase 2', pinCode: '144022', lat: 31.2942, lng: 75.6012 },
    ],
  },

  // 22. Rajasthan
  {
    city: 'Jaipur',
    state: 'Rajasthan',
    tier: 2,
    localities: [
      { name: 'Vaishali Nagar', pinCode: '302021', lat: 26.9124, lng: 75.7412 },
      { name: 'Malviya Nagar', pinCode: '302017', lat: 26.8542, lng: 75.8181 },
      { name: 'Mansarovar', pinCode: '302020', lat: 26.8612, lng: 75.7654 },
      { name: 'C Scheme', pinCode: '302001', lat: 26.9081, lng: 75.8012 },
      { name: 'Jagatpura', pinCode: '302017', lat: 26.8214, lng: 75.8451 },
    ],
  },
  {
    city: 'Udaipur',
    state: 'Rajasthan',
    tier: 2,
    localities: [
      { name: 'Fatehpura', pinCode: '313001', lat: 24.6124, lng: 73.6912 },
      { name: 'Hiran Magri', pinCode: '313002', lat: 24.5681, lng: 73.7154 },
      { name: 'Shobhagpura', pinCode: '313001', lat: 24.6241, lng: 73.7112 },
    ],
  },
  {
    city: 'Jodhpur',
    state: 'Rajasthan',
    tier: 3,
    localities: [
      { name: 'Shastri Nagar', pinCode: '342003', lat: 26.2712, lng: 73.0124 },
      { name: 'Ratanada', pinCode: '342011', lat: 26.2812, lng: 73.0381 },
    ],
  },

  // 23. Sikkim
  {
    city: 'Gangtok',
    state: 'Sikkim',
    tier: 3,
    localities: [
      { name: 'MG Marg', pinCode: '737101', lat: 27.3314, lng: 88.6138 },
      { name: 'Deorali', pinCode: '737102', lat: 27.3181, lng: 88.6081 },
      { name: 'Tadong', pinCode: '737102', lat: 27.3054, lng: 88.5981 },
    ],
  },
  {
    city: 'Namchi',
    state: 'Sikkim',
    tier: 3,
    localities: [
      { name: 'Central Park', pinCode: '737126', lat: 27.1681, lng: 88.3642 },
      { name: 'Samdruptse', pinCode: '737126', lat: 27.1812, lng: 88.3512 },
    ],
  },

  // 24. Tamil Nadu
  {
    city: 'Chennai',
    state: 'Tamil Nadu',
    tier: 1,
    localities: [
      { name: 'OMR Sholinganallur', pinCode: '600119', lat: 12.9012, lng: 80.2281 },
      { name: 'Anna Nagar', pinCode: '600040', lat: 13.0854, lng: 80.2104 },
      { name: 'Velachery', pinCode: '600042', lat: 12.9812, lng: 80.2184 },
      { name: 'Adyar', pinCode: '600020', lat: 13.0012, lng: 80.2564 },
      { name: 'Besant Nagar', pinCode: '600090', lat: 12.9981, lng: 80.2681 },
      { name: 'Porur', pinCode: '600116', lat: 13.0381, lng: 80.1581 },
    ],
  },
  {
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    tier: 2,
    localities: [
      { name: 'RS Puram', pinCode: '641002', lat: 11.0081, lng: 76.9451 },
      { name: 'Saravanampatti', pinCode: '641035', lat: 11.0781, lng: 76.9981 },
      { name: 'Gandhipuram', pinCode: '641012', lat: 11.0181, lng: 76.9681 },
    ],
  },
  {
    city: 'Madurai',
    state: 'Tamil Nadu',
    tier: 3,
    localities: [
      { name: 'KK Nagar', pinCode: '625020', lat: 9.9381, lng: 78.1481 },
      { name: 'Anna Nagar', pinCode: '625020', lat: 9.9241, lng: 78.1554 },
    ],
  },

  // 25. Tripura
  {
    city: 'Agartala',
    state: 'Tripura',
    tier: 3,
    localities: [
      { name: 'Kunjaban', pinCode: '799006', lat: 23.8542, lng: 91.2854 },
      { name: 'Banamalipur', pinCode: '799001', lat: 23.8341, lng: 91.2912 },
      { name: 'Dhaleswar', pinCode: '799007', lat: 23.8381, lng: 91.2981 },
    ],
  },
  {
    city: 'Dharmanagar',
    state: 'Tripura',
    tier: 3,
    localities: [
      { name: 'College Road', pinCode: '799250', lat: 24.3781, lng: 92.1642 },
      { name: 'Bajar Road', pinCode: '799250', lat: 24.3681, lng: 92.1581 },
    ],
  },

  // 26. Uttar Pradesh
  {
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    tier: 2,
    localities: [
      { name: 'Gomti Nagar', pinCode: '226010', lat: 26.8512, lng: 80.9981 },
      { name: 'Hazratganj', pinCode: '226001', lat: 26.8467, lng: 80.9462 },
      { name: 'Indira Nagar', pinCode: '226016', lat: 26.8841, lng: 80.9854 },
      { name: 'Aliganj', pinCode: '226024', lat: 26.8912, lng: 80.9412 },
      { name: 'Sushant Golf City', pinCode: '226030', lat: 26.7854, lng: 81.0124 },
    ],
  },
  {
    city: 'Noida',
    state: 'Uttar Pradesh',
    tier: 1,
    localities: [
      { name: 'Sector 62', pinCode: '201309', lat: 28.6281, lng: 77.3681 },
      { name: 'Sector 137', pinCode: '201305', lat: 28.5142, lng: 77.4054 },
      { name: 'Sector 150', pinCode: '201310', lat: 28.4412, lng: 77.4812 },
      { name: 'Sector 78', pinCode: '201307', lat: 28.5681, lng: 77.3854 },
    ],
  },
  {
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    tier: 2,
    localities: [
      { name: 'Sigra', pinCode: '221010', lat: 25.3181, lng: 82.9854 },
      { name: 'Bhelupur', pinCode: '221005', lat: 25.2981, lng: 82.9941 },
      { name: 'Shivpur', pinCode: '221003', lat: 25.3542, lng: 82.9681 },
    ],
  },
  {
    city: 'Kanpur',
    state: 'Uttar Pradesh',
    tier: 2,
    localities: [
      { name: 'Swaroop Nagar', pinCode: '208002', lat: 26.4812, lng: 80.3124 },
      { name: 'Civil Lines', pinCode: '208001', lat: 26.4712, lng: 80.3451 },
    ],
  },

  // 27. Uttarakhand
  {
    city: 'Dehradun',
    state: 'Uttarakhand',
    tier: 2,
    localities: [
      { name: 'Rajpur Road', pinCode: '248009', lat: 30.3681, lng: 78.0754 },
      { name: 'Sahastradhara Road', pinCode: '248013', lat: 30.3412, lng: 78.0851 },
      { name: 'Vasant Vihar', pinCode: '248006', lat: 30.3214, lng: 78.0124 },
    ],
  },
  {
    city: 'Haridwar',
    state: 'Uttarakhand',
    tier: 3,
    localities: [
      { name: 'Ranipur', pinCode: '249407', lat: 29.9312, lng: 78.1142 },
      { name: 'Jwalapur', pinCode: '249407', lat: 29.9214, lng: 78.1254 },
    ],
  },
  {
    city: 'Rishikesh',
    state: 'Uttarakhand',
    tier: 3,
    localities: [
      { name: 'Tapovan', pinCode: '249192', lat: 30.1341, lng: 78.3241 },
      { name: 'Muni Ki Reti', pinCode: '249192', lat: 30.1214, lng: 78.3112 },
    ],
  },

  // 28. West Bengal
  {
    city: 'Kolkata',
    state: 'West Bengal',
    tier: 1,
    localities: [
      { name: 'New Town Action Area 1', pinCode: '700156', lat: 22.5842, lng: 88.4654 },
      { name: 'Salt Lake Sector 5', pinCode: '700091', lat: 22.5712, lng: 88.4341 },
      { name: 'Ballygunge', pinCode: '700019', lat: 22.5281, lng: 88.3654 },
      { name: 'Alipore', pinCode: '700027', lat: 22.5312, lng: 88.3341 },
      { name: 'Rajarhat', pinCode: '700135', lat: 22.6142, lng: 88.4812 },
      { name: 'Behala', pinCode: '700034', lat: 22.4981, lng: 88.3184 },
    ],
  },
  {
    city: 'Siliguri',
    state: 'West Bengal',
    tier: 3,
    localities: [
      { name: 'Sevoke Road', pinCode: '734001', lat: 26.7312, lng: 88.4354 },
      { name: 'Pradhan Nagar', pinCode: '734003', lat: 26.7214, lng: 88.4181 },
      { name: 'Matigara', pinCode: '734010', lat: 26.7112, lng: 88.3841 },
    ],
  },
  {
    city: 'Durgapur',
    state: 'West Bengal',
    tier: 3,
    localities: [
      { name: 'City Centre', pinCode: '713216', lat: 23.5381, lng: 87.2941 },
      { name: 'Benachity', pinCode: '713213', lat: 23.5512, lng: 87.3112 },
    ],
  },

  // 29. Andaman and Nicobar Islands (UT)
  {
    city: 'Port Blair',
    state: 'Andaman and Nicobar Islands',
    tier: 3,
    localities: [
      { name: 'Aberdeen Bazaar', pinCode: '744101', lat: 11.6681, lng: 92.7412 },
      { name: 'Dollygunj', pinCode: '744103', lat: 11.6412, lng: 92.7154 },
      { name: 'Garacharma', pinCode: '744105', lat: 11.6214, lng: 92.7081 },
    ],
  },

  // 30. Chandigarh (UT)
  {
    city: 'Chandigarh',
    state: 'Chandigarh',
    tier: 2,
    localities: [
      { name: 'Sector 17', pinCode: '160017', lat: 30.7412, lng: 76.7781 },
      { name: 'Sector 35', pinCode: '160035', lat: 30.7281, lng: 76.7642 },
      { name: 'Sector 8', pinCode: '160008', lat: 30.7512, lng: 76.7912 },
      { name: 'IT Park', pinCode: '160101', lat: 30.7214, lng: 76.8451 },
    ],
  },

  // 31. Dadra and Nagar Haveli and Daman and Diu (UT)
  {
    city: 'Daman',
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    tier: 3,
    localities: [
      { name: 'Nani Daman', pinCode: '396210', lat: 20.4181, lng: 72.8341 },
      { name: 'Moti Daman', pinCode: '396220', lat: 20.4012, lng: 72.8254 },
      { name: 'Devka Beach Road', pinCode: '396210', lat: 20.4412, lng: 72.8451 },
    ],
  },
  {
    city: 'Silvassa',
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    tier: 3,
    localities: [
      { name: 'Tokarkhada', pinCode: '396230', lat: 20.2712, lng: 72.9981 },
      { name: 'Samarvarni', pinCode: '396230', lat: 20.2812, lng: 73.0124 },
    ],
  },

  // 32. Delhi (UT)
  {
    city: 'New Delhi',
    state: 'Delhi',
    tier: 1,
    localities: [
      { name: 'Connaught Place', pinCode: '110001', lat: 28.6315, lng: 77.2167 },
      { name: 'Vasant Kunj', pinCode: '110070', lat: 28.5281, lng: 77.1542 },
      { name: 'Hauz Khas', pinCode: '110016', lat: 28.5494, lng: 77.2001 },
      { name: 'Greater Kailash 2', pinCode: '110048', lat: 28.5341, lng: 77.2412 },
      { name: 'Dwarka Sector 10', pinCode: '110075', lat: 28.5812, lng: 77.0581 },
      { name: 'Rohini Sector 13', pinCode: '110085', lat: 28.7181, lng: 77.1241 },
    ],
  },

  // 33. Jammu and Kashmir (UT)
  {
    city: 'Srinagar',
    state: 'Jammu and Kashmir',
    tier: 2,
    localities: [
      { name: 'Rajbagh', pinCode: '190008', lat: 34.0681, lng: 74.8214 },
      { name: 'Lal Chowk', pinCode: '190001', lat: 34.0712, lng: 74.8112 },
      { name: 'Hyderpora', pinCode: '190014', lat: 34.0341, lng: 74.7854 },
      { name: 'Nishat', pinCode: '190019', lat: 34.1214, lng: 74.8812 },
    ],
  },
  {
    city: 'Jammu',
    state: 'Jammu and Kashmir',
    tier: 2,
    localities: [
      { name: 'Gandhi Nagar', pinCode: '180004', lat: 32.7054, lng: 74.8642 },
      { name: 'Channi Himmat', pinCode: '180015', lat: 32.6841, lng: 74.8854 },
      { name: 'Bahu Plaza', pinCode: '180012', lat: 32.7112, lng: 74.8712 },
    ],
  },

  // 34. Ladakh (UT)
  {
    city: 'Leh',
    state: 'Ladakh',
    tier: 3,
    localities: [
      { name: 'Main Bazaar', pinCode: '194101', lat: 34.1642, lng: 77.5841 },
      { name: 'Choglamsar', pinCode: '194104', lat: 34.1214, lng: 77.6012 },
      { name: 'Changspa', pinCode: '194101', lat: 34.1712, lng: 77.5754 },
    ],
  },
  {
    city: 'Kargil',
    state: 'Ladakh',
    tier: 3,
    localities: [
      { name: 'Baroo', pinCode: '194103', lat: 34.5542, lng: 76.1341 },
      { name: 'Biamathang', pinCode: '194103', lat: 34.5612, lng: 76.1281 },
    ],
  },

  // 35. Lakshadweep (UT)
  {
    city: 'Kavaratti',
    state: 'Lakshadweep',
    tier: 3,
    localities: [
      { name: 'Kavaratti Island Central', pinCode: '682555', lat: 10.5667, lng: 72.6417 },
      { name: 'Helipad Area', pinCode: '682555', lat: 10.5741, lng: 72.6481 },
    ],
  },
  {
    city: 'Agatti',
    state: 'Lakshadweep',
    tier: 3,
    localities: [
      { name: 'Airport Colony', pinCode: '682553', lat: 10.8241, lng: 72.1812 },
      { name: 'Eastern Beach', pinCode: '682553', lat: 10.8354, lng: 72.1942 },
    ],
  },

  // 36. Puducherry (UT)
  {
    city: 'Puducherry',
    state: 'Puducherry',
    tier: 2,
    localities: [
      { name: 'White Town', pinCode: '605001', lat: 11.9341, lng: 79.8354 },
      { name: 'Auroville Main Road', pinCode: '605101', lat: 12.0081, lng: 79.8112 },
      { name: 'Lawspet', pinCode: '605008', lat: 11.9681, lng: 79.8214 },
      { name: 'Muthialpet', pinCode: '605003', lat: 11.9542, lng: 79.8312 },
    ],
  },
  {
    city: 'Karaikal',
    state: 'Puducherry',
    tier: 3,
    localities: [
      { name: 'Church Street', pinCode: '609602', lat: 10.9254, lng: 79.8381 },
      { name: 'Kottucherry', pinCode: '609609', lat: 10.9542, lng: 79.8254 },
    ],
  },
];
