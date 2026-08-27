export interface ColumnDef {
  name: string;
  type: string;
  nullable: boolean;
  isPrimary?: boolean;
  defaultVal?: string;
  foreignKey?: string;
  constraints?: string[];
  description: string;
}

export interface TableDef {
  id: string;
  name: string;
  description: string;
  columns: ColumnDef[];
  indexes: string[];
  relationships: {
    type: '1:N' | 'N:1' | '1:1';
    targetTable: string;
    targetColumn: string;
    sourceColumn: string;
  }[];
}

export interface EnumDef {
  name: string;
  values: string[];
  description: string;
}

export const BARTERX_ENUMS: EnumDef[] = [
  {
    name: 'id_verification_status_enum',
    values: ['pending', 'approved', 'rejected'],
    description: 'Government ID verification lifecycle for KYC compliance.'
  },
  {
    name: 'account_tier_enum',
    values: ['free', 'gold'],
    description: 'Subscription tier granting premium search boosts and advanced multi-way loops.'
  },
  {
    name: 'item_category_enum',
    values: ['Vehicles', 'Electronics', 'Property', 'Fashion', 'Services', 'Miscellaneous'],
    description: 'High-level taxonomical classification for barter assets.'
  },
  {
    name: 'estimated_value_tier_enum',
    values: ['Low', 'Medium', 'High', 'Luxury/Vehicles'],
    description: 'Algorithmic value grouping to ensure fair trades without monetary currency.'
  },
  {
    name: 'item_status_enum',
    values: ['available', 'reserved', 'swapped'],
    description: 'Asset lifecycle state in the global barter inventory.'
  },
  {
    name: 'loop_type_enum',
    values: ['direct_2_way', 'triple_3_way'],
    description: 'Topology of the bartering exchange graph (bilateral vs triangular cycle).'
  },
  {
    name: 'trade_loop_status_enum',
    values: ['matching', 'proposed', 'contracts_signed', 'in_transit', 'completed'],
    description: 'End-to-end multi-party trade resolution workflow status.'
  },
  {
    name: 'delivery_status_enum',
    values: ['pending_payment', 'quote_accepted', 'pickup_scheduled', 'in_transit', 'delivered'],
    description: 'Logistics tracking status across integrated shipping carriers.'
  },
  {
    name: 'payment_status_enum',
    values: ['unpaid', 'split_paid'],
    description: 'Payment settlement status for freight and delivery fees.'
  },
  {
    name: 'payment_type_enum',
    values: ['gold_subscription', 'single_item_boost', 'contract_escrow_fee'],
    description: 'Platform monetization streams and value-add transactional fees.'
  }
];

export const BARTERX_TABLES: TableDef[] = [
  {
    id: 'users',
    name: 'users',
    description: 'Stores user accounts, identity verification, trust ratings, and subscription status.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPrimary: true, defaultVal: 'gen_random_uuid()', description: 'Unique surrogate identifier for user.' },
      { name: 'email', type: 'VARCHAR(320)', nullable: false, description: 'Unique contact and authentication address.' },
      { name: 'password_hash', type: 'TEXT', nullable: false, description: 'Bcrypt/Argon2 cryptographic password digest.' },
      { name: 'full_name', type: 'VARCHAR(255)', nullable: false, description: 'Legal name of the account holder.' },
      { name: 'created_at', type: 'TIMESTAMPTZ', nullable: false, defaultVal: 'CURRENT_TIMESTAMP', description: 'UTC registration timestamp.' },
      { name: 'is_verified', type: 'BOOLEAN', nullable: false, defaultVal: 'false', description: 'Flags whether email/phone identity has been validated.' },
      { name: 'trust_rating', type: 'DECIMAL(4,2)', nullable: false, defaultVal: '0.00', constraints: ['0.00 <= trust_rating <= 5.00'], description: 'Reputation score calculated from completed swaps.' },
      { name: 'id_verification_status', type: 'id_verification_status_enum', nullable: false, defaultVal: "'pending'", description: 'KYC identity document review status.' },
      { name: 'account_tier', type: 'account_tier_enum', nullable: false, defaultVal: "'free'", description: 'Membership level (free vs gold subscriber).' },
      { name: 'subscription_expires_at', type: 'TIMESTAMPTZ', nullable: true, description: 'Expiry timestamp for Gold account tier.' }
    ],
    indexes: [
      'CREATE INDEX idx_users_email ON users(email);',
      'CREATE INDEX idx_users_account_tier ON users(account_tier);',
      'CREATE INDEX idx_users_trust_rating ON users(trust_rating DESC);'
    ],
    relationships: [
      { type: '1:N', targetTable: 'items', targetColumn: 'owner_id', sourceColumn: 'id' },
      { type: '1:N', targetTable: 'hooks_wishlist', targetColumn: 'user_id', sourceColumn: 'id' },
      { type: '1:N', targetTable: 'premium_transactions', targetColumn: 'user_id', sourceColumn: 'id' }
    ]
  },
  {
    id: 'items',
    name: 'items',
    description: 'Stores barterable items and their ownership, valuation, location, availability, and premium boost status.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPrimary: true, defaultVal: 'gen_random_uuid()', description: 'Unique asset identifier.' },
      { name: 'owner_id', type: 'UUID', nullable: false, foreignKey: 'users.id (ON DELETE CASCADE)', description: 'Foreign key to item owner user.' },
      { name: 'title', type: 'VARCHAR(255)', nullable: false, description: 'Listing title.' },
      { name: 'description', type: 'TEXT', nullable: false, description: 'Detailed condition and description.' },
      { name: 'category', type: 'item_category_enum', nullable: false, description: 'Asset category classification.' },
      { name: 'estimated_value_tier', type: 'estimated_value_tier_enum', nullable: false, description: 'Algorithmic value band for balanced trades.' },
      { name: 'latitude', type: 'DECIMAL(10,7)', nullable: true, constraints: ['-90.0 <= latitude <= 90.0'], description: 'GPS Latitude for proximity calculation.' },
      { name: 'longitude', type: 'DECIMAL(10,7)', nullable: true, constraints: ['-180.0 <= longitude <= 180.0'], description: 'GPS Longitude for proximity calculation.' },
      { name: 'city', type: 'VARCHAR(150)', nullable: true, description: 'City location string.' },
      { name: 'country', type: 'VARCHAR(150)', nullable: true, description: 'Country location string.' },
      { name: 'status', type: 'item_status_enum', nullable: false, defaultVal: "'available'", description: 'Listing lifecycle state.' },
      { name: 'is_boosted', type: 'BOOLEAN', nullable: false, defaultVal: 'false', description: 'Priority visibility flag.' },
      { name: 'boost_expires_at', type: 'TIMESTAMPTZ', nullable: true, description: 'Timestamp when featured boost expires.' }
    ],
    indexes: [
      'CREATE INDEX idx_items_owner_id ON items(owner_id);',
      'CREATE INDEX idx_items_category ON items(category);',
      'CREATE INDEX idx_items_status ON items(status);',
      'CREATE INDEX idx_items_estimated_value_tier ON items(estimated_value_tier);',
      'CREATE INDEX idx_items_location ON items(latitude, longitude) WHERE latitude IS NOT NULL;',
      'CREATE INDEX idx_items_city_country ON items(country, city);',
      'CREATE INDEX idx_items_boosted ON items(is_boosted, boost_expires_at) WHERE is_boosted = true;'
    ],
    relationships: [
      { type: 'N:1', targetTable: 'users', targetColumn: 'id', sourceColumn: 'owner_id' }
    ]
  },
  {
    id: 'hooks_wishlist',
    name: 'hooks_wishlist',
    description: 'Stores user wishlist and matching preferences for desired barter opportunities.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPrimary: true, defaultVal: 'gen_random_uuid()', description: 'Unique wishlist hook identifier.' },
      { name: 'user_id', type: 'UUID', nullable: false, foreignKey: 'users.id (ON DELETE CASCADE)', description: 'Target user seeking assets.' },
      { name: 'search_query_text', type: 'TEXT', nullable: false, description: 'Natural language search intent or item keywords.' },
      { name: 'preferred_category', type: 'item_category_enum', nullable: true, description: 'Filter category preference.' },
      { name: 'max_distance_miles', type: 'DECIMAL(10,2)', nullable: true, constraints: ['max_distance_miles >= 0.00'], description: 'Proximity limit in miles.' }
    ],
    indexes: [
      'CREATE INDEX idx_hooks_wishlist_user_id ON hooks_wishlist(user_id);',
      'CREATE INDEX idx_hooks_wishlist_pref_category ON hooks_wishlist(preferred_category);'
    ],
    relationships: [
      { type: 'N:1', targetTable: 'users', targetColumn: 'id', sourceColumn: 'user_id' }
    ]
  },
  {
    id: 'trade_loops',
    name: 'trade_loops',
    description: 'Stores direct and multi-user barter trade loops used by the matching engine.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPrimary: true, defaultVal: 'gen_random_uuid()', description: 'Unique swap graph loop identifier.' },
      { name: 'loop_type', type: 'loop_type_enum', nullable: false, description: 'Graph topology: direct_2_way or triple_3_way cycle.' },
      { name: 'involved_user_ids', type: 'UUID[]', nullable: false, constraints: ['cardinality(involved_user_ids) >= 2'], description: 'PostgreSQL array of participating user UUIDs.' },
      { name: 'status', type: 'trade_loop_status_enum', nullable: false, defaultVal: "'matching'", description: 'State of multi-party negotiation/settlement.' }
    ],
    indexes: [
      'CREATE INDEX idx_trade_loops_status ON trade_loops(status);',
      'CREATE INDEX idx_trade_loops_loop_type ON trade_loops(loop_type);',
      'CREATE INDEX idx_trade_loops_involved_users ON trade_loops USING GIN (involved_user_ids);'
    ],
    relationships: [
      { type: '1:N', targetTable: 'digital_contracts', targetColumn: 'trade_loop_id', sourceColumn: 'id' },
      { type: '1:N', targetTable: 'deliveries_logistics', targetColumn: 'trade_loop_id', sourceColumn: 'id' }
    ]
  },
  {
    id: 'digital_contracts',
    name: 'digital_contracts',
    description: 'Stores legally relevant digital barter contracts for high-value transactions.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPrimary: true, defaultVal: 'gen_random_uuid()', description: 'Digital contract record UUID.' },
      { name: 'trade_loop_id', type: 'UUID', nullable: false, foreignKey: 'trade_loops.id (ON DELETE CASCADE)', description: 'Associated trade loop.' },
      { name: 'legal_contract_text', type: 'TEXT', nullable: false, description: 'Legally compliant barter agreement terms.' },
      { name: 'party_a_signed', type: 'BOOLEAN', nullable: false, defaultVal: 'false', description: 'Signature flag for initiator party A.' },
      { name: 'party_b_signed', type: 'BOOLEAN', nullable: false, defaultVal: 'false', description: 'Signature flag for participant party B.' },
      { name: 'party_c_signed', type: 'BOOLEAN', nullable: false, defaultVal: 'false', description: 'Signature flag for triangular party C (if 3-way).' },
      { name: 'signed_at', type: 'TIMESTAMPTZ', nullable: true, description: 'Timestamp when all parties ratified the contract.' }
    ],
    indexes: [
      'CREATE INDEX idx_digital_contracts_trade_loop_id ON digital_contracts(trade_loop_id);'
    ],
    relationships: [
      { type: 'N:1', targetTable: 'trade_loops', targetColumn: 'id', sourceColumn: 'trade_loop_id' }
    ]
  },
  {
    id: 'deliveries_logistics',
    name: 'deliveries_logistics',
    description: 'Tracks transportation, delivery costs, delivery status, and payment state for barter trades.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPrimary: true, defaultVal: 'gen_random_uuid()', description: 'Logistics tracking identifier.' },
      { name: 'trade_loop_id', type: 'UUID', nullable: false, foreignKey: 'trade_loops.id (ON DELETE CASCADE)', description: 'Target trade loop.' },
      { name: 'carrier_name', type: 'VARCHAR(255)', nullable: false, description: 'Courier or freight provider.' },
      { name: 'delivery_status', type: 'delivery_status_enum', nullable: false, defaultVal: "'pending_payment'", description: 'Physical item dispatch status.' },
      { name: 'total_delivery_cost', type: 'DECIMAL(18,2)', nullable: false, constraints: ['total_delivery_cost >= 0.00'], description: 'Total logistics freight charge.' },
      { name: 'party_a_cost_share', type: 'DECIMAL(18,2)', nullable: false, defaultVal: '0.00', constraints: ['party_a_cost_share >= 0.00'], description: 'Split contribution paid by Party A.' },
      { name: 'party_b_cost_share', type: 'DECIMAL(18,2)', nullable: false, defaultVal: '0.00', constraints: ['party_b_cost_share >= 0.00'], description: 'Split contribution paid by Party B.' },
      { name: 'payment_status', type: 'payment_status_enum', nullable: false, defaultVal: "'unpaid'", description: 'Settlement state of delivery split fee.' }
    ],
    indexes: [
      'CREATE INDEX idx_deliveries_logistics_trade_loop_id ON deliveries_logistics(trade_loop_id);',
      'CREATE INDEX idx_deliveries_logistics_delivery_status ON deliveries_logistics(delivery_status);',
      'CREATE INDEX idx_deliveries_logistics_payment_status ON deliveries_logistics(payment_status);'
    ],
    relationships: [
      { type: 'N:1', targetTable: 'trade_loops', targetColumn: 'id', sourceColumn: 'trade_loop_id' }
    ]
  },
  {
    id: 'premium_transactions',
    name: 'premium_transactions',
    description: 'Provides financial accounting records for BarterX monetization features.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPrimary: true, defaultVal: 'gen_random_uuid()', description: 'Financial ledger transaction UUID.' },
      { name: 'user_id', type: 'UUID', nullable: false, foreignKey: 'users.id (ON DELETE CASCADE)', description: 'Transacting user account.' },
      { name: 'payment_type', type: 'payment_type_enum', nullable: false, description: 'Monetization product type.' },
      { name: 'amount_paid', type: 'DECIMAL(18,2)', nullable: false, constraints: ['amount_paid >= 0.00'], description: 'Monetary settlement value charged.' },
      { name: 'payment_gateway_reference', type: 'VARCHAR(255)', nullable: false, description: 'Unique payment provider idempotent charge reference.' },
      { name: 'transaction_date', type: 'TIMESTAMPTZ', nullable: false, defaultVal: 'CURRENT_TIMESTAMP', description: 'UTC settlement timestamp.' }
    ],
    indexes: [
      'CREATE INDEX idx_premium_transactions_user_id ON premium_transactions(user_id);',
      'CREATE INDEX idx_premium_transactions_ref ON premium_transactions(payment_gateway_reference);',
      'CREATE INDEX idx_premium_transactions_date ON premium_transactions(transaction_date DESC);',
      'CREATE INDEX idx_premium_transactions_payment_type ON premium_transactions(payment_type);'
    ],
    relationships: [
      { type: 'N:1', targetTable: 'users', targetColumn: 'id', sourceColumn: 'user_id' }
    ]
  }
];

export const SAMPLE_SIMULATED_DATA = {
  users: [
    {
      id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
      email: 'elena.rostova@example.com',
      full_name: 'Elena Rostova',
      trust_rating: '4.95',
      id_verification_status: 'approved',
      account_tier: 'gold',
      is_verified: true
    },
    {
      id: 'f9e8d7c6-b5a4-4321-9876-fedcba098765',
      email: 'marcus.vance@example.com',
      full_name: 'Marcus Vance',
      trust_rating: '4.82',
      id_verification_status: 'approved',
      account_tier: 'free',
      is_verified: true
    },
    {
      id: '3c2b1a0f-9e8d-4765-b432-10fedcba9876',
      email: 'sophia.chen@example.com',
      full_name: 'Sophia Chen',
      trust_rating: '5.00',
      id_verification_status: 'approved',
      account_tier: 'gold',
      is_verified: true
    }
  ],
  items: [
    {
      id: 'd1e2f3a4-b5c6-4789-a012-3456789abcde',
      owner: 'Elena Rostova',
      title: '2023 Tesla Model Y Long Range',
      category: 'Vehicles',
      estimated_value_tier: 'Luxury/Vehicles',
      city: 'Austin',
      country: 'USA',
      status: 'available',
      is_boosted: true
    },
    {
      id: 'e2f3a4b5-c6d7-4890-b123-456789abcdef',
      owner: 'Marcus Vance',
      title: 'Custom Off-Grid Solar Trailer & Studio',
      category: 'Property',
      estimated_value_tier: 'Luxury/Vehicles',
      city: 'Boulder',
      country: 'USA',
      status: 'available',
      is_boosted: false
    },
    {
      id: 'f3a4b5c6-d7e8-4901-c234-56789abcdef0',
      owner: 'Sophia Chen',
      title: 'Commercial Audio/Video Production Suite',
      category: 'Electronics',
      estimated_value_tier: 'High',
      city: 'Seattle',
      country: 'USA',
      status: 'reserved',
      is_boosted: true
    }
  ],
  trade_loops: [
    {
      id: '9a8b7c6d-5e4f-4321-8765-43210fedcba9',
      loop_type: 'triple_3_way',
      involved_users: ['Elena Rostova', 'Marcus Vance', 'Sophia Chen'],
      status: 'contracts_signed',
      cycle: 'Elena (Tesla) ➔ Marcus (Solar Studio) ➔ Sophia (AV Suite) ➔ Elena'
    }
  ]
};
