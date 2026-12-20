import type { LocationsMap } from '../types';

export const LOCATIONS: LocationsMap = {
  India: {
    currency: 'INR',
    symbol: '₹',
    states: {
      Maharashtra: {
        cities: [
          {
            name: 'Mumbai',
            lat: 19.076,
            lng: 72.8777,
            intro:
              'Beyond the sea link and predictable brunch spots, Mumbai hides art deco libraries, intertidal marine walks, and late-night print studios.',
          },
          {
            name: 'Pune',
            lat: 18.5204,
            lng: 73.8567,
            intro:
              'A city of quiet hill trails, independent theatre collectives, and century-old botanical archives.',
          },
          {
            name: 'Nashik',
            lat: 19.9975,
            lng: 73.7898,
            intro:
              'Basalt ridges, artisanal vineyards, and ancient stepwells tucked away from the highway.',
          },
          {
            name: 'Lonavala',
            lat: 18.7557,
            lng: 73.4091,
            intro:
              'Monsoon mist, Karst caves, and forest trails above the Konkan escarpment.',
          },
          {
            name: 'Mahabaleshwar',
            lat: 17.9307,
            lng: 73.6477,
            intro: 'Red laterite plateaus, strawberry farms, and quiet forest paths.',
          },
          {
            name: 'Alibaug',
            lat: 18.6414,
            lng: 72.8722,
            intro: 'Coastal forts, quiet coves, and ceramic retreats across the harbour.',
          },
          {
            name: 'Chhatrapati Sambhajinagar',
            lat: 19.8762,
            lng: 75.3433,
            intro: 'Rock-cut architectural marvels and handloom Himroo weaving traditions.',
          },
          {
            name: 'Kolhapur',
            lat: 16.705,
            lng: 74.2433,
            intro: 'Historic craft guilds, wrestling akhadas, and lakeside architecture.',
          },
          {
            name: 'Ratnagiri',
            lat: 16.9902,
            lng: 73.312,
            intro: 'Konkan cliffs, tidal rock carvings, and quiet fishing harbours.',
          },
          {
            name: 'Satara',
            lat: 17.6805,
            lng: 74.0183,
            intro: 'Gateway to the UNESCO-listed Kaas volcanic plateau and quiet Koyna backwaters.',
          },
        ],
      },
      Karnataka: {
        cities: [
          {
            name: 'Bengaluru',
            lat: 12.9716,
            lng: 77.5946,
            intro:
              'Behind the tech corridors lie canopy-shaded printmaking studios, vintage watchmakers, and Sunday birding walks.',
          },
          {
            name: 'Mysuru',
            lat: 12.2958,
            lng: 76.6394,
            intro: 'Palace libraries, traditional inlay artisans, and calm tree-lined avenues.',
          },
          {
            name: 'Hampi',
            lat: 15.335,
            lng: 76.46,
            intro: 'Boulder-strewn river landscapes, coracle crossings, and Vijayanagara ruins.',
          },
          {
            name: 'Coorg',
            lat: 12.3375,
            lng: 75.8069,
            intro: 'Shade-grown coffee estates, mist-draped ridges, and Kodava heritage.',
          },
          {
            name: 'Gokarna',
            lat: 14.5479,
            lng: 74.3188,
            intro: 'Cliffside coastal treks linking secluded crescent coves.',
          },
          {
            name: 'Chikmagalur',
            lat: 13.3161,
            lng: 75.772,
            intro: 'High-altitude coffee hills and quiet forest homestays.',
          },
          {
            name: 'Mulki',
            lat: 13.0913,
            lng: 74.7945,
            intro: 'Coastal river mouth town known for Shambhavi backwaters and surf culture.',
          },
        ],
      },
      Delhi: {
        cities: [
          {
            name: 'New Delhi',
            lat: 28.6139,
            lng: 77.209,
            intro:
              'Mughal-era stepwells, independent bookbinders in Mehrauli, and dawn heritage walks through Lutyens gardens.',
          },
        ],
      },
      Goa: {
        cities: [
          {
            name: 'Panaji',
            lat: 15.4909,
            lng: 73.8278,
            intro:
              'Latin Quarter alleys in Fontainhas, independent azulejo tile studios, and quiet riverfront galleries.',
          },
          {
            name: 'Margao',
            lat: 15.2832,
            lng: 73.9862,
            intro: 'Indo-Portuguese mansions, spice markets, and South Goan cultural archives.',
          },
          {
            name: 'Anjuna',
            lat: 15.5736,
            lng: 73.7407,
            intro: 'Red cliffs, flea market collectors, and coastal sunsets.',
          },
          {
            name: 'Palolem',
            lat: 15.01,
            lng: 74.0232,
            intro: 'Calm bay kayaking and mangrove backwater exploration.',
          },
        ],
      },
      'Himachal Pradesh': {
        cities: [
          {
            name: 'Shimla',
            lat: 31.1048,
            lng: 77.1734,
            intro: 'Cedar ridge walks and colonial-era railway heritage.',
          },
          {
            name: 'Manali',
            lat: 32.2432,
            lng: 77.1892,
            intro: 'Alpine valleys, traditional woodcraft, and high-pass trails.',
          },
          {
            name: 'Dharamshala',
            lat: 32.219,
            lng: 76.3234,
            intro: 'Tibetan monastic libraries, slate-roofed villages, and Dhauladhar trails.',
          },
          {
            name: 'Bir',
            lat: 32.0439,
            lng: 76.7235,
            intro: 'Paragliding ridges, pottery studios, and quiet tea gardens.',
          },
          {
            name: 'Kasol',
            lat: 32.01,
            lng: 77.315,
            intro: 'Parvati river trails and mountain village walks.',
          },
          {
            name: 'Spiti',
            lat: 32.2461,
            lng: 78.0349,
            intro: 'High-altitude cold desert monasteries, fossil villages, and clear night skies.',
          },
          {
            name: 'Palampur',
            lat: 32.1109,
            lng: 76.5363,
            intro: 'Kangra Valley tea gardens and the historic pottery settlement of Andretta.',
          },
        ],
      },
      Uttarakhand: {
        cities: [
          {
            name: 'Dehradun',
            lat: 30.3165,
            lng: 78.0322,
            intro: 'Sal forests, historic survey archives, and Himalayan foothills.',
          },
          {
            name: 'Rishikesh',
            lat: 30.0869,
            lng: 78.2676,
            intro: 'Ganga river rapids, quiet forest trails, and acoustic soundscapes.',
          },
          {
            name: 'Mussoorie',
            lat: 30.4598,
            lng: 78.0644,
            intro: 'Cloud-wrapped ridge bookstores and oak forest walks.',
          },
          {
            name: 'Nainital',
            lat: 29.3919,
            lng: 79.4542,
            intro: 'Glacial lakes and Kumaoni ridge trails.',
          },
          {
            name: 'Almora',
            lat: 29.5892,
            lng: 79.6467,
            intro: 'Copper craft traditions and quiet pine-scented ridges.',
          },
          {
            name: 'Chopta',
            lat: 30.4836,
            lng: 79.2116,
            intro: 'Alpine meadows and stargazing beneath Chandrashila.',
          },
        ],
      },
      Rajasthan: {
        cities: [
          {
            name: 'Jaipur',
            lat: 26.9124,
            lng: 75.7873,
            intro:
              'Block-printing ateliers in Sanganer, astronomical instruments at Jantar Mantar, and hidden stepwells.',
          },
          {
            name: 'Udaipur',
            lat: 24.5854,
            lng: 73.7125,
            intro: 'Miniature painting studios and quiet lakeside ghats.',
          },
          {
            name: 'Jodhpur',
            lat: 26.2389,
            lng: 73.0243,
            intro: 'Blue-washed old lanes and desert rock parks.',
          },
          {
            name: 'Jaisalmer',
            lat: 26.9157,
            lng: 70.9083,
            intro: 'Living sandstone fortresses and Thar stargazing.',
          },
          {
            name: 'Pushkar',
            lat: 26.4897,
            lng: 74.5511,
            intro: 'Desert hills and acoustic music gatherings.',
          },
          {
            name: 'Bundi',
            lat: 25.4305,
            lng: 75.6499,
            intro: 'Forgotten baoris (stepwells) and faded muraled palaces.',
          },
        ],
      },
      Kerala: {
        cities: [
          {
            name: 'Kochi',
            lat: 9.9312,
            lng: 76.2673,
            intro:
              'Fort Kochi spice warehouses turned contemporary art spaces, letterpress studios, and twilight ferry rides.',
          },
          {
            name: 'Munnar',
            lat: 10.0889,
            lng: 77.0595,
            intro: 'Shola forest trails and high-range tea estates.',
          },
          {
            name: 'Alleppey',
            lat: 9.4981,
            lng: 76.3388,
            intro: 'Sunrise kayak routes through narrow village canals.',
          },
          {
            name: 'Varkala',
            lat: 8.7379,
            lng: 76.7163,
            intro: 'Laterite red cliffs and quiet surf mornings.',
          },
          {
            name: 'Wayanad',
            lat: 11.6854,
            lng: 76.132,
            intro: 'Prehistoric cave art and bamboo craft collectives.',
          },
          {
            name: 'Kozhikode',
            lat: 11.2588,
            lng: 75.7804,
            intro: 'Historic timber shipyards in Beypore and culinary heritage.',
          },
        ],
      },
      'Tamil Nadu': {
        cities: [
          {
            name: 'Chennai',
            lat: 13.0827,
            lng: 80.2707,
            intro: 'Mylapore heritage walks, carnatic vinyl archives, and dawn turtle conservation.',
          },
          {
            name: 'Puducherry',
            lat: 11.9416,
            lng: 79.8083,
            intro: 'Handmade paper factories, Franco-Tamil architecture, and ceramic studios in Auroville.',
          },
          {
            name: 'Ooty',
            lat: 11.4102,
            lng: 76.695,
            intro: 'Nilgiri botanical archives and mountain rail journeys.',
          },
          {
            name: 'Kodaikanal',
            lat: 10.2381,
            lng: 77.4892,
            intro: 'Mist-filled shola forests and astronomical observatories.',
          },
          {
            name: 'Madurai',
            lat: 9.9252,
            lng: 78.1198,
            intro: 'Ancient temple architecture and dawn flower markets.',
          },
          {
            name: 'Coimbatore',
            lat: 11.0168,
            lng: 76.9558,
            intro: 'Handloom weaving clusters and Western Ghats foothills.',
          },
          {
            name: 'Auroville',
            lat: 12.007,
            lng: 79.8107,
            intro: 'Experimental township featuring acoustic research gardens, crafts, and forest trails.',
          },
        ],
      },
      'West Bengal': {
        cities: [
          {
            name: 'Kolkata',
            lat: 22.5726,
            lng: 88.3639,
            intro: 'College Street rare book alleys, Kumartuli clay studios, and heritage tramways.',
          },
          {
            name: 'Darjeeling',
            lat: 27.041,
            lng: 88.2663,
            intro: 'Single-estate tea tasting and Himalayan ridge bookstores.',
          },
          {
            name: 'Kalimpong',
            lat: 27.0594,
            lng: 88.4695,
            intro: 'Cactus nurseries, Tibetan thangka art, and quiet monasteries.',
          },
          {
            name: 'Shantiniketan',
            lat: 23.6776,
            lng: 87.6852,
            intro: 'Open-air art campuses, terracotta craft, and Baul music.',
          },
        ],
      },
      Meghalaya: {
        cities: [
          {
            name: 'Shillong',
            lat: 25.5788,
            lng: 91.8933,
            intro: 'Independent vinyl cafes, misty pine hills, and Khasi musical heritage.',
          },
          {
            name: 'Cherrapunji',
            lat: 25.2702,
            lng: 91.7323,
            intro: 'Living root bridges and limestone canyon trails.',
          },
          {
            name: 'Dawki',
            lat: 25.1846,
            lng: 92.0175,
            intro: 'Crystal-clear Umngot river kayaking.',
          },
        ],
      },
      'Arunachal Pradesh': {
        cities: [
          { name: 'Tawang', lat: 27.5861, lng: 91.8594 },
          { name: 'Ziro', lat: 27.595, lng: 93.8385 },
        ],
      },
      Nagaland: { cities: [{ name: 'Kohima', lat: 25.6751, lng: 94.1086 }] },
      Sikkim: { cities: [{ name: 'Gangtok', lat: 27.3314, lng: 88.6138 }] },
      Gujarat: {
        cities: [
          {
            name: 'Ahmedabad',
            lat: 23.0225,
            lng: 72.5714,
            intro: 'Old-city pol architecture, participatory museums, and independent textile archives.',
          },
          { name: 'Bhuj', lat: 23.242, lng: 69.6669 },
          {
            name: 'Dhordo',
            lat: 23.8165,
            lng: 69.5146,
            intro: 'Edge of the Great Rann of Kutch salt desert and seasonal home of Rann Utsav.',
          },
        ],
      },
      'Uttar Pradesh': {
        cities: [
          { name: 'Varanasi', lat: 25.3176, lng: 82.9739 },
          { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
        ],
      },
      'Madhya Pradesh': {
        cities: [
          { name: 'Bhopal', lat: 23.2599, lng: 77.4126 },
          { name: 'Pachmarhi', lat: 22.4674, lng: 78.4346 },
        ],
      },
      Ladakh: {
        cities: [
          { name: 'Leh', lat: 34.1526, lng: 77.5771 },
          {
            name: 'Hanle',
            lat: 32.7805,
            lng: 78.9839,
            intro: 'India’s first designated dark sky reserve surrounding the high-altitude observatory.',
          },
        ],
      },
      Assam: {
        cities: [
          { name: 'Guwahati', lat: 26.1445, lng: 91.7362 },
          { name: 'Majuli', lat: 26.95, lng: 94.1667 },
        ],
      },
      Odisha: {
        cities: [
          { name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
          { name: 'Puri', lat: 19.8135, lng: 85.8312 },
        ],
      },
      Telangana: {
        cities: [
          {
            name: 'Hyderabad',
            lat: 17.385,
            lng: 78.4867,
            intro: 'Open cultural spaces, Deccan heritage lanes, and annual literary gatherings.',
          },
        ],
      },
      'Andhra Pradesh': {
        cities: [
          { name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
          {
            name: 'Bangarupalem',
            lat: 13.1955,
            lng: 78.8981,
            intro: 'Rural orchard region in Chittoor district home to residential slow pottery.',
          },
        ],
      },
      Punjab: { cities: [{ name: 'Amritsar', lat: 31.634, lng: 74.8723 }] },
      Haryana: {
        cities: [
          {
            name: 'Gurugram',
            lat: 28.4595,
            lng: 77.0266,
            intro: 'Home to Museo Camera and independent contemporary arts venues.',
          },
          {
            name: 'Faridabad',
            lat: 28.4089,
            lng: 77.3178,
            intro: 'Host city of the annual Surajkund International Crafts Mela.',
          },
        ],
      },
      Chandigarh: {
        cities: [
          {
            name: 'Chandigarh',
            lat: 30.7333,
            lng: 76.7794,
            intro: 'Modernist civic planning paired with Nek Chand’s reclaimed sculpture gardens.',
          },
        ],
      },
      Bihar: { cities: [{ name: 'Patna', lat: 25.5941, lng: 85.1376 }] },
      Jharkhand: { cities: [{ name: 'Ranchi', lat: 23.3441, lng: 85.3096 }] },
      Chhattisgarh: { cities: [{ name: 'Raipur', lat: 21.2514, lng: 81.6296 }] },
      'Jammu and Kashmir': { cities: [{ name: 'Srinagar', lat: 34.0837, lng: 74.7973 }] },
      Tripura: { cities: [{ name: 'Agartala', lat: 23.8315, lng: 91.2868 }] },
      Manipur: { cities: [{ name: 'Imphal', lat: 24.817, lng: 93.9368 }] },
      Mizoram: { cities: [{ name: 'Aizawl', lat: 23.7271, lng: 92.7176 }] },
    },
  },
  'United Kingdom': {
    currency: 'GBP',
    symbol: '£',
    states: {
      England: {
        cities: [
          {
            name: 'London',
            lat: 51.5074,
            lng: -0.1278,
            intro:
              'Independent zine libraries, secret architectural courtyards, and mudlarking along the Thames foreshore.',
          },
        ],
      },
      Scotland: {
        cities: [
          {
            name: 'Edinburgh',
            lat: 55.9533,
            lng: -3.1883,
            intro: "Old Town wynds, independent printmakers, and Arthur's Seat dawn climbs.",
          },
        ],
      },
    },
  },
  'United States': {
    currency: 'USD',
    symbol: '$',
    states: {
      California: {
        cities: [
          {
            name: 'Los Angeles',
            lat: 34.0522,
            lng: -118.2437,
            intro: 'Hidden hillside stairways, esoteric libraries, and desert sound baths.',
          },
          {
            name: 'San Francisco',
            lat: 37.7749,
            lng: -122.4194,
            intro: 'Fog-wrapped coastal trails, letterpress workshops, and maritime archives.',
          },
        ],
      },
      'New York': {
        cities: [
          {
            name: 'New York City',
            lat: 40.7128,
            lng: -74.006,
            intro: 'Subway architecture tours, rooftop observatories, and rare book rooms.',
          },
        ],
      },
    },
  },
  Japan: {
    currency: 'JPY',
    symbol: '¥',
    states: {
      Kanto: {
        cities: [
          {
            name: 'Tokyo',
            lat: 35.6762,
            lng: 139.6503,
            intro: 'Listening bars in Jinbocho, traditional bookbinding studios, and quiet moss gardens.',
          },
        ],
      },
      Kansai: {
        cities: [
          {
            name: 'Kyoto',
            lat: 35.0116,
            lng: 135.7681,
            intro: 'Natural indigo dyeing ateliers and hidden bamboo paths.',
          },
        ],
      },
    },
  },
  Singapore: {
    currency: 'SGD',
    symbol: 'S$',
    states: {
      'Central Region': {
        cities: [
          {
            name: 'Singapore',
            lat: 1.3521,
            lng: 103.8198,
            intro: 'Peranakan shophouse archives, nocturnal mangrove kayaking, and independent print studios.',
          },
        ],
      },
    },
  },
  Portugal: {
    currency: 'EUR',
    symbol: '€',
    states: {
      'Lisbon District': {
        cities: [
          {
            name: 'Lisbon',
            lat: 38.7223,
            lng: -9.1393,
            intro: 'Tile-restoration workshops, hilltop miradouros, and century-old glove shops.',
          },
        ],
      },
      Norte: {
        cities: [
          {
            name: 'Porto',
            lat: 41.1579,
            lng: -8.6291,
            intro: 'Historic Neo-Gothic bookshops, azulejo-tiled stations, and Douro riverfront walks.',
          },
        ],
      },
    },
  },
  France: {
    currency: 'EUR',
    symbol: '€',
    states: {
      'Île-de-France': {
        cities: [
          {
            name: 'Paris',
            lat: 48.8566,
            lng: 2.3522,
            intro: 'Covered glass arcades, botanical specimen archives, and independent perfume ateliers.',
          },
        ],
      },
    },
  },
  Australia: {
    currency: 'AUD',
    symbol: 'A$',
    states: {
      Victoria: {
        cities: [
          {
            name: 'Melbourne',
            lat: 37.8136,
            lng: 144.9631,
            intro: 'Laneway bookshops, ceramic collectives, and coastal rockpool walks.',
          },
        ],
      },
    },
  },
  Morocco: {
    currency: 'MAD',
    symbol: 'MAD ',
    states: {
      'Marrakech-Safi': {
        cities: [
          {
            name: 'Marrakech',
            lat: 31.6295,
            lng: -7.9811,
            intro: 'Natural pigment dye pits, quiet courtyard gardens, and desert astronomy.',
          },
        ],
      },
    },
  },
};
