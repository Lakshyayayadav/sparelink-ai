/* SpareLink AI — simulated Nagpur industrial dataset.
   All inventory is SIMULATED demo data, not live verified stock. */
window.SL_SEED = (function () {
  const AREA_GEO = {
    'Butibori MIDC': { lat: 20.9265, lng: 78.9977, zone: 'South Industrial Corridor' },
    'Hingna MIDC': { lat: 21.067, lng: 78.98, zone: 'West Industrial Corridor' },
    'MIHAN SEZ': { lat: 21.03, lng: 79.03, zone: 'South-East Logistics Hub' },
    'Kalmeshwar': { lat: 21.244, lng: 78.895, zone: 'North Industrial Belt' },
    'Sitabuldi Market': { lat: 21.1458, lng: 79.0826, zone: 'Central Spares Market' },
    'Wardha Road': { lat: 21.077, lng: 79.051, zone: 'South Trade Belt' },
    'Kamptee Road': { lat: 21.162, lng: 79.133, zone: 'North-East Belt' },
    'Amravati Road (Wadi)': { lat: 21.152, lng: 78.993, zone: 'North-West Belt' },
    'Dighori': { lat: 21.091, lng: 79.095, zone: 'South-East Belt' },
    'Nagpur Central': { lat: 21.145, lng: 79.088, zone: 'Central Business District' }
  };

  const BRANDS = ['SKF', 'FAG', 'NTN', 'NSK', 'Timken', 'Crompton', 'Siemens', 'ABB', 'Schneider',
    'Delta', 'Kirloskar', 'Havells', 'Gates', 'Fenner', 'Bando', 'Parker', 'Yuken', 'SMC',
    'Janatics', 'Rotex', 'Bonfiglioli', 'Norden', 'Siemens', 'L&T', 'Hindustan', 'Import'];

  const SUPPLIERS = [
    { key: 'bbt', name: 'Bharat Bearings & Transmission', supplier_type: 'distributor', area: 'Sitabuldi Market', address: 'Shop 14, Central Avenue, Sitabuldi, Nagpur 440012', phone: '+91 98230 41122', email: 'sales@bharatbearings.demo', rating: 4.7, verified: true, specialties: 'Bearings, V-belts, oil seals, couplings', response_mins: 12, open_hours: '10:00 – 19:30' },
    { key: 'vid', name: 'Vidarbha Industrial Traders', supplier_type: 'trader', area: 'Hingna MIDC', address: 'Plot C-22, MIDC Hingna Road, Nagpur 440016', phone: '+91 98600 22840', email: 'orders@vidarbhaind.demo', rating: 4.4, verified: true, specialties: 'Fasteners, bearings, hydraulic fittings', response_mins: 25, open_hours: '09:30 – 18:30' },
    { key: 'htm', name: 'Hi-Tech Motion Systems', supplier_type: 'distributor', area: 'Butibori MIDC', address: 'Plot R-8, Butibori Industrial Area, Nagpur 441122', phone: '+91 90280 55610', email: 'desk@hitechmotion.demo', rating: 4.8, verified: true, specialties: 'Motors, gearboxes, VFDs, conveyor drives', response_mins: 9, open_hours: '09:00 – 20:00' },
    { key: 'shp', name: 'Shree Hydraulics & Pneumatics', supplier_type: 'repair_shop', area: 'Kamptee Road', address: '28 Yadav Nagar, Kamptee Road, Nagpur 440026', phone: '+91 93750 77420', email: 'service@shreehyd.demo', rating: 4.5, verified: true, specialties: 'Hydraulic hoses, pumps, cylinder repair, seals', response_mins: 18, open_hours: '09:00 – 19:00' },
    { key: 'mas', name: 'MIHAN Automation Solutions', supplier_type: 'distributor', area: 'MIHAN SEZ', address: 'Unit 112, Sez Zone, MIHAN, Nagpur 441108', phone: '+91 91580 44312', email: 'hello@mihanauto.demo', rating: 4.6, verified: true, specialties: 'PLC modules, sensors, contactors, drives', response_mins: 15, open_hours: '09:30 – 18:00' },
    { key: 'kew', name: 'Kalmeshwar Engineering Works', supplier_type: 'manufacturer', area: 'Kalmeshwar', address: 'G-41 Industrial Estate, Kalmeshwar 441501', phone: '+91 99234 61180', email: 'works@kalmeshwar-engg.demo', rating: 4.2, verified: true, specialties: 'Sprockets, couplings, machined components', response_mins: 40, open_hours: '08:30 – 18:00' },
    { key: 'wps', name: 'Wardha Road Plant Spares', supplier_type: 'trader', area: 'Wardha Road', address: 'Beside Flyover, Wardha Road, Nagpur 440015', phone: '+91 96570 93345', email: 'sales@wrplantspares.demo', rating: 4.1, verified: false, specialties: 'Pumps, valves, gaskets, filters', response_mins: 35, open_hours: '10:00 – 19:00' },
    { key: 'dmp', name: 'Dighori Motor & Pump Repair', supplier_type: 'repair_shop', area: 'Dighori', address: 'Ring Road, Dighori Square, Nagpur 440034', phone: '+91 88880 12907', email: 'shop@dighorimotor.demo', rating: 4.3, verified: false, specialties: 'Refurbished motors, pump repair, rewinding', response_mins: 30, open_hours: '09:00 – 20:00' },
    { key: 'npt', name: 'Nagpur Power Transmission', supplier_type: 'distributor', area: 'Amravati Road (Wadi)', address: 'Opp. Wadi Naka, Amravati Road, Nagpur 440023', phone: '+91 97640 30125', email: 'npt.sales@nagpurpower.demo', rating: 4.5, verified: true, specialties: 'Belts, chains, sprockets, taper bushes', response_mins: 20, open_hours: '09:30 – 19:30' },
    { key: 'bsh', name: 'Butibori Spares Hub', supplier_type: 'trader', area: 'Butibori MIDC', address: 'Shed 6, MIDC Main Road, Butibori 441122', phone: '+91 91300 66214', email: 'hub@butiborispares.demo', rating: 3.9, verified: false, specialties: 'General plant spares, consumables, filters', response_mins: 45, open_hours: '08:00 – 20:00' }
  ];

  // key, supplier, part, category, brand, model, specs, qty, price, condition, lead, keywords, desc
  const INV = [
    ['b1', 'bbt', 'SKF Deep Groove Ball Bearing 6205-2RS1', 'Bearings', 'SKF', '6205-2RS1', 'Bore 25 mm · OD 52 mm · W 15 mm · Rubber sealed', 48, 640, 'new', 0, '6205 2rs bearing ball deep groove rubber seal 25mm', 'Genuine SKF, sealed on both sides, factory packed.'],
    ['b2', 'vid', 'NTN Ball Bearing 6205-2RS', 'Bearings', 'NTN', '6205-2RS', 'Bore 25 mm · OD 52 mm · W 15 mm · Contact seal', 24, 520, 'new', 0, '6205 2rs bearing ball deep groove ntn 25mm', 'Japanese make, equivalent fitment for 6205 applications.'],
    ['b3', 'htm', 'FAG 6205-2RSR Ball Bearing', 'Bearings', 'FAG', '6205-2RSR', 'Bore 25 mm · OD 52 mm · W 15 mm · Sealed', 16, 610, 'new', 1, '6205 2rsr bearing ball deep groove fag 25mm', 'Schaeffler FAG, stocked in Butibori warehouse.'],
    ['b4', 'npt', 'Metal Shielded Bearing 6205-ZZ (Import)', 'Bearings', 'Import', '6205-ZZ', 'Bore 25 mm · OD 52 mm · W 15 mm · Metal shield', 120, 285, 'new', 0, '6205 zz 2z shielded bearing ball 25mm import', 'Budget import bearing, metal shields, high-volume stock.'],
    ['b5', 'dmp', 'Refurbished SKF 6205-2RS Bearing (Grade A)', 'Bearings', 'SKF', '6205-2RS', 'Bore 25 mm · OD 52 mm · Ultrasonically cleaned', 30, 210, 'refurbished', 2, '6205 2rs used refurbished bearing skf', 'Workshop-refurbished, 30-day replacement note included.'],
    ['b6', 'bbt', 'SKF 6305-2RS Deep Groove Bearing', 'Bearings', 'SKF', '6305-2RS', 'Bore 25 mm · OD 62 mm · W 17 mm · Sealed', 22, 890, 'new', 0, '6305 2rs bearing 25mm heavier load', 'Higher load rating than 6205, same 25 mm bore.'],
    ['b7', 'vid', 'NSK Taper Roller Bearing 30205', 'Bearings', 'NSK', '30205', 'Bore 25 mm · OD 52 mm · T 16.25 mm · Tapered', 12, 745, 'new', 2, '30205 taper roller bearing 25mm', 'For combined radial and axial loads.'],
    ['b8', 'htm', 'SKF Spherical Roller Bearing 22212 EK', 'Bearings', 'SKF', '22212 EK', 'Bore 60 mm · OD 110 mm · W 28 mm · Tapered bore', 6, 6480, 'new', 3, '22212 ek spherical roller bearing 60mm', 'Heavy-duty bearing for vibrating screens and crushers.'],
    ['b9', 'bbt', 'Timken 6206-2RS Ball Bearing', 'Bearings', 'Timken', '6206-2RS', 'Bore 30 mm · OD 62 mm · W 16 mm · Sealed', 34, 585, 'new', 0, '6206 2rs bearing 30mm', 'Next size up from 6205 (30 mm bore).'],
    ['b10', 'bsh', 'SKF 6204-2RS1 Ball Bearing', 'Bearings', 'SKF', '6204-2RS1', 'Bore 20 mm · OD 47 mm · W 14 mm · Sealed', 60, 410, 'new', 0, '6204 2rs bearing 20mm', 'Common small-machine bearing.'],

    ['v1', 'npt', 'Gates V-Belt B-58 (17x1400 Li)', 'Belts', 'Gates', 'B-58', 'B-section · 17 mm top width · 1400 mm inside length', 40, 720, 'new', 0, 'v belt b58 b section gates 1400', 'Standard B-section industrial V-belt.'],
    ['v2', 'bbt', 'Fenner V-Belt SPZ 1250', 'Belts', 'Fenner', 'SPZ 1250', 'SPZ section · 1250 mm pitch length', 26, 480, 'new', 0, 'spz 1250 v belt fenner', 'Narrow section belt for compact drives.'],
    ['v3', 'npt', 'Bando V-Belt A-42', 'Belts', 'Bando', 'A-42', 'A-section · 13 mm top width · 1067 mm length', 55, 265, 'new', 0, 'a42 a 42 v belt bando', 'Light duty A-section belt.'],
    ['v4', 'bsh', 'Timing Belt 8M-1200-30', 'Belts', 'Import', '8M-1200-30', 'HTD 8M pitch · 1200 mm · 30 mm width', 10, 2340, 'new', 3, 'timing belt htd 8m 1200 30', 'For synchronous conveyor drives.'],

    ['m1', 'htm', 'Crompton 5 HP Three-Phase Induction Motor', 'Motors', 'Crompton', 'GD3-5HP-4P', '3.7 kW · 1440 rpm · 4 pole · Frame 112M · Foot mounted', 8, 18400, 'new', 1, '5hp 3.7kw induction motor three phase foot mounted 1440rpm', 'IE3 efficiency, B3 mounting, 415 V.'],
    ['m2', 'dmp', 'Refurbished Siemens 3 HP Motor (Rewound)', 'Motors', 'Siemens', '1LE1-3HP', '2.2 kW · 1440 rpm · 4 pole · Frame 100L', 4, 8900, 'refurbished', 2, '3hp 2.2kw motor siemens rewound', 'Fully rewound with test certificate.'],
    ['m3', 'htm', 'ABB 10 HP Flange Mounted Motor', 'Motors', 'ABB', 'M3BP-10HP', '7.5 kW · 1440 rpm · B5 flange · IE3', 3, 32600, 'new', 4, '10hp 7.5kw abb motor flange b5', 'Flange-mounted for pump and gearbox coupling.'],
    ['m4', 'mas', 'Havells 1 HP Single-Phase Motor', 'Motors', 'Havells', 'MH1-1HP', '0.75 kW · 2880 rpm · Capacitor start', 14, 6450, 'new', 1, '1hp single phase motor 0.75kw', 'For small blowers and conveyors.'],
    ['m5', 'dmp', 'Crompton 2 HP Motor (Used, Tested)', 'Motors', 'Crompton', 'GD2-2HP', '1.5 kW · 1440 rpm · Refurbished bearings', 6, 5200, 'used', 1, '2hp 1.5kw used motor crompton', 'Tested under load, sold with 15-day note.'],

    ['g1', 'htm', 'Bonfiglioli Worm Gearbox VF44 (Ratio 1:30)', 'Gearboxes', 'Bonfiglioli', 'VF44-30', 'Centre distance 44 mm · Ratio 1:30 · IEC 80B5 input', 4, 21400, 'new', 5, 'worm gearbox vf44 ratio 30 reducer', 'Aluminium housing worm reducer.'],
    ['g2', 'kew', 'Norden Worm Gearbox 1:20 (Refurbished)', 'Gearboxes', 'Norden', 'NM-50-20', 'Ratio 1:20 · 50 mm centres · Oil refilled', 2, 12800, 'refurbished', 3, 'worm gearbox nordea 1:20 reducer refurbished', 'Serviced reducer with new oil seals.'],
    ['g3', 'htm', 'Planetary Gearbox 1:10 (5 kW)', 'Gearboxes', 'Import', 'PLF90-10', 'Ratio 1:10 · 5 kW · Flange output', 2, 38200, 'new', 7, 'planetary gearbox 1:10 5kw', 'Compact high-torque planetary unit.'],

    ['p1', 'wps', 'Kirloskar 3 HP Centrifugal Monoblock Pump', 'Pumps', 'Kirloskar', 'KDS-335', '3 HP · 3 phase · 40 mm suction · 32 mm delivery · 24 m head', 5, 15750, 'new', 2, 'monoblock pump 3hp centrifugal kirloskar 40mm', 'Cast iron body, for utility water circulation.'],
    ['p2', 'shp', 'Hydraulic Gear Pump 8 cc/rev', 'Pumps', 'Yuken', 'HG-08', '8 cc/rev · 250 bar · clockwise rotation', 7, 9800, 'new', 1, 'hydraulic gear pump 8cc 250 bar yuken', 'For machine tool hydraulic power packs.'],
    ['p3', 'dmp', 'Submersible Pump 2 HP (Refurbished)', 'Pumps', 'Crompton', 'SP-2HP', '1.5 kW · 50 mm outlet · 30 m head', 3, 7600, 'refurbished', 2, 'submersible pump 2hp 1.5kw refurbished', 'Rewound winding, new mechanical seal.'],
    ['p4', 'wps', 'Slurry Pump Impeller 4x3 (High Chrome)', 'Pumps', 'Import', '4x3-AH', 'High chrome alloy · 4x3 AH slurry pump', 6, 11200, 'new', 4, 'slurry pump impeller high chrome 4x3', 'Wear-resistant impeller for ash handling.'],

    ['s1', 'shp', 'Mechanical Seal 25 mm (Single Spring)', 'Seals & Gaskets', 'Import', 'MS-25', 'Shaft 25 mm · Ceramic/carbon faces · Viton O-ring', 42, 640, 'new', 0, 'mechanical seal 25mm pump seal', 'Universal single-spring pump seal.'],
    ['s2', 'shp', 'Oil Seal 25x47x7 mm (NBR)', 'Seals & Gaskets', 'Import', 'TC-25-47-7', '25 mm ID · 47 mm OD · 7 mm width · Nitrile', 180, 55, 'new', 0, 'oil seal 25x47x7 nbr tc', 'Bearing-housing lip seal, high-volume pack stock.'],
    ['s3', 'wps', 'Spiral Wound Gasket 2 inch (SS316/Graphite)', 'Seals & Gaskets', 'Import', 'SWG-2', '2 inch Class 150 · SS316 winding · graphite filler', 28, 470, 'new', 1, 'spiral wound gasket 2 inch ss316 graphite', 'For steam and process piping flanges.'],
    ['s4', 'bbt', 'O-Ring Kit (NBR, 30 Sizes)', 'Seals & Gaskets', 'Import', 'ORK-30', 'NBR 70 shore · 30 common sizes · boxed', 20, 890, 'new', 0, 'o ring kit nbr 30 sizes', 'Workshop assortment kit.'],

    ['c1', 'mas', 'Schneider Contactor 32 A (3 Pole)', 'Electrical', 'Schneider', 'LC1D32M7', '32 A AC-3 · 415 V coil · 3 pole', 24, 3280, 'new', 1, 'contactor 32a schneider lc1d32 415v', 'TeSys D series contactor.'],
    ['c2', 'mas', 'L&T 3-Pole MPCB 32 A', 'Electrical', 'L&T', 'MN-32', '32 A · 25 kA breaking · adjustable 25–32 A', 11, 4150, 'new', 2, 'mpcb 32a l&t motor protection circuit breaker', 'Motor protection circuit breaker.'],
    ['c3', 'mas', 'Delta VFD 5.5 kW (MS300)', 'Electrical', 'Delta', 'VFD055MS43A', '5.5 kW · 3 phase 415 V · 0–400 Hz', 4, 24600, 'new', 3, 'vfd 5.5kw delta ms300 drive inverter', 'Vector control drive with keypad.'],
    ['c4', 'bsh', 'ABB VFD 2.2 kW (ACS380)', 'Electrical', 'ABB', 'ACS380-04', '2.2 kW · 3 phase 415 V · wall mounted', 5, 17800, 'new', 5, 'vfd 2.2kw abb acs380 drive', 'Compact machinery drive.'],
    ['c5', 'vid', 'Siemens S7-1200 PLC CPU 1214C', 'Electrical', 'Siemens', '6ES7214-1AG40', '14 DI · 10 DO · 2 AI · 24 V DC', 3, 41200, 'new', 7, 'plc siemens s7-1200 1214c cpu', 'Programmable controller for line automation.'],
    ['c6', 'mas', 'Inductive Proximity Sensor M18 PNP NO', 'Sensors', 'SMC', 'PS-18-PNP', 'M18 · 8 mm sensing · PNP NO · 10–30 V DC', 64, 780, 'new', 0, 'proximity sensor m18 pnp no inductive 8mm', 'IP67 brass body, 2 m cable.'],
    ['c7', 'mas', 'Photoelectric Sensor (Diffuse, 30 cm)', 'Sensors', 'Janatics', 'PE-D30', 'Diffuse reflective · 30 cm range · PNP', 22, 1450, 'new', 1, 'photoelectric sensor diffuse 30cm pnp', 'For conveyor part detection.'],
    ['c8', 'vid', 'Rotary Encoder 1000 PPR (Incremental)', 'Sensors', 'Import', 'E-1000-5V', '1000 PPR · 5–24 V · 6 mm shaft', 8, 3250, 'new', 2, 'rotary encoder 1000 ppr incremental', 'Line-speed feedback encoder.'],

    ['h1', 'shp', 'Hydraulic Hose 1/2 inch R2 (Per Metre)', 'Hydraulics', 'Parker', 'R2-12', '1/2 inch · 2 wire braid · 350 bar working', 200, 320, 'new', 0, 'hydraulic hose 1/2 r2 parker per metre', 'Cut to length, crimping available on site.'],
    ['h2', 'shp', 'Hydraulic Hose 3/4 inch R2 (Per Metre)', 'Hydraulics', 'Parker', 'R2-19', '3/4 inch · 2 wire braid · 250 bar', 120, 465, 'new', 0, 'hydraulic hose 3/4 r2', 'For high-flow return lines.'],
    ['h3', 'shp', 'Solenoid Valve 5/2, 1/4 inch (4V210-08)', 'Hydraulics', 'Import', '4V210-08', '5/2 way · 1/4 inch · 24 V DC coil', 30, 1180, 'new', 1, 'solenoid valve 5/2 4v210-08 24vdc pneumatic', 'Pneumatic directional control valve.'],
    ['h4', 'shp', 'Hydraulic Cylinder Seal Kit 63/36', 'Hydraulics', 'Import', 'SK-63-36', 'Bore 63 mm · rod 36 mm · PU seals', 9, 2150, 'new', 2, 'hydraulic cylinder seal kit 63 36', 'Complete rod and piston seal kit.'],
    ['h5', 'vid', 'Pressure Gauge 0–250 bar (Glycerine)', 'Hydraulics', 'Import', 'PG-250', '0–250 bar · 63 mm dial · 1/4 BSP bottom', 25, 720, 'new', 1, 'pressure gauge 250 bar glycerine 63mm', 'Filled gauge for vibrating lines.'],

    ['t1', 'npt', 'Roller Chain 08B-1 (10 ft Box)', 'Power Transmission', 'Import', '08B-1', '1/2 inch pitch · single strand · 10 ft', 18, 1380, 'new', 0, 'roller chain 08b-1 1/2 inch pitch', 'Standard simplex chain.'],
    ['t2', 'kew', 'Sprocket 19T for 08B Chain (Machined)', 'Power Transmission', 'Import', 'SP-19T-08B', '19 teeth · 08B · 25 mm bore · keyed', 12, 1620, 'new', 3, 'sprocket 19t 08b chain 25mm bore', 'Machined in-house, hardened teeth optional.'],
    ['t3', 'npt', 'Taper Lock Bush 1610 (25 mm)', 'Power Transmission', 'Import', 'TLB-1610-25', '1610 · 25 mm bore · 3/8 BSW', 44, 285, 'new', 0, 'taper lock bush 1610 25mm', 'For pulley and sprocket mounting.'],
    ['t4', 'kew', 'Pin Bush Coupling FC-8 (Machined)', 'Power Transmission', 'Import', 'FC-8', 'FC-8 · 8 pins · 40 mm max bore', 7, 3450, 'new', 4, 'pin bush coupling fc-8 flexible', 'Machined casting with nitrile bushes.'],
    ['t5', 'npt', 'Rotex Jaw Coupling 28 (98 Sh A)', 'Power Transmission', 'Rotex', 'ROTEX-28', 'Size 28 · 38 mm max bore · spider 98 Sh A', 10, 2680, 'new', 2, 'rotex jaw coupling 28 spider', 'Torsionally flexible coupling.'],

    ['f1', 'bsh', 'Air Compressor Filter Element (10 HP)', 'Filters', 'Import', 'AF-10HP', 'For 10 HP reciprocating compressor · 1/2 inch', 32, 690, 'new', 1, 'air compressor filter element 10hp', 'Direct replacement element.'],
    ['f2', 'wps', 'Bag Filter 160x1000 mm (Polyester)', 'Filters', 'Import', 'BF-160-1000', '160 mm dia · 1000 mm length · 5 micron', 60, 340, 'new', 2, 'bag filter polyester 5 micron dust collector', 'For dust collection units.'],
    ['f3', 'bsh', 'Hydraulic Return Filter 10 Micron', 'Filters', 'Import', 'RF-10', '10 micron · 60 L/min · spin-on', 16, 980, 'new', 1, 'hydraulic return filter 10 micron spin on', 'Power pack return line filter.'],

    ['x1', 'kew', 'Conveyor Idler Roller 89 mm x 750 mm', 'Material Handling', 'Hindustan', 'ID-89-750', '89 mm dia · 750 mm face · 20 mm shaft', 24, 1240, 'new', 5, 'conveyor idler roller 89mm 750mm', 'Bearing-housed idler for belt conveyors.'],
    ['x2', 'kew', 'Conveyor Belt 600 mm EP 2-Ply (Per Metre)', 'Material Handling', 'Import', 'EP-600-2', '600 mm width · 2 ply · 6 mm top cover', 90, 1080, 'new', 6, 'conveyor belt 600mm ep 2 ply per metre', 'Cut to length, jointing available.'],
    ['x3', 'bsh', 'Gear Coupling Grease (1 kg)', 'Lubricants', 'Import', 'GC-1KG', 'Lithium complex · EP additive · 1 kg', 40, 420, 'new', 0, 'gear coupling grease 1kg lithium ep', 'For heavily loaded couplings.'],
    ['x4', 'vid', 'Fastener Kit M10 (HT Bolts & Nuts, 100 pcs)', 'Fasteners', 'Import', 'HT-M10-100', 'M10 · 8.8 grade · 100 mm · zinc plated', 22, 1650, 'new', 1, 'ht bolt nut kit m10 8.8 grade', 'Plant maintenance fastener kit.']
  ];

  const INVENTORY = INV.map(function (r) {
    return {
      key: r[0], supplier_key: r[1], part_name: r[2], category: r[3], brand: r[4],
      model_no: r[5], specs: r[6], qty: r[7], price: r[8], unit: r[3] === 'Lubricants' ? 'kg' : (r[2].indexOf('Per Metre') > -1 ? 'm' : 'pcs'),
      condition: r[9], lead_time_days: r[10], keywords: r[11], description: r[12]
    };
  });

  const DEMO_ACCOUNTS = [
    { email: 'factory@demo.in', password: 'demo1234', name: 'Rohit Deshmukh', role: 'factory', org_name: 'Suryodaya Precision Components Pvt Ltd', area: 'Butibori MIDC', phone: '+91 98220 14570' },
    { email: 'supplier@demo.in', password: 'demo1234', name: 'Amit Bharuka', role: 'supplier', org_name: 'Bharat Bearings & Transmission', area: 'Sitabuldi Market', phone: '+91 98230 41122', supplier_key: 'bbt' },
    { email: 'admin@demo.in', password: 'demo1234', name: 'SpareLink Admin', role: 'admin', org_name: 'SpareLink AI', area: 'Nagpur Central', phone: '+91 90000 00000' }
  ];

  return {
    AREA_GEO: AREA_GEO, BRANDS: BRANDS, SUPPLIERS: SUPPLIERS,
    INVENTORY: INVENTORY, DEMO_ACCOUNTS: DEMO_ACCOUNTS
  };
})();
