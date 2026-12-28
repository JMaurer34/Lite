export interface ScenarioSource {
  system: string;
  metric: string;
  value: string;
}

export interface ScenarioFigure {
  label: string;
  value: string;
  compare: string;
}

export interface ScenarioSignal {
  text: string;
  figure?: ScenarioFigure;
}

export interface DerivedMetric {
  value: string;
  text: string;
}

export interface ValidationItem {
  label: string;
  value: string;
}

export interface ScenarioValidation {
  label: string;
  items: ValidationItem[];
}

export interface ScenarioInterpretation {
  headline: string[];
  support?: string;
}

export interface ScenarioPriority {
  label?: string;
  text: string;
}

export interface ScenarioAction {
  account: string;
  amount: string;
  amountLabel?: string;
  detail: string;
  steps: string[];
}

export interface ScenarioOwner {
  label?: string;
  name: string;
  role: string;
}

export interface DeliveryChannel {
  system: string;
  detail: string;
}

export interface Scenario {
  id: string;
  signal: ScenarioSignal;
  sources: ScenarioSource[];
  headlineMetric: { value: string; label: string };
  derivedMetrics?: DerivedMetric[];
  validation?: ScenarioValidation;
  interpretation: ScenarioInterpretation;
  priority?: ScenarioPriority;
  actions?: ScenarioAction[];
  owner?: ScenarioOwner;
  supportingOwner?: { name: string; role: string };
  deliveryLabel?: string;
  deliveryChannels?: DeliveryChannel[];
}

export const scenarios: Scenario[] = [
  {
    id: 'revenue-collections',
    signal: {
      text: 'Revenue is 8% below plan this month.',
      figure: { label: 'Monthly revenue', value: '$2.46M', compare: '$2.67M plan' },
    },
    sources: [
      { system: 'NetSuite', metric: 'Monthly revenue', value: '$2.46M' },
      { system: 'Salesforce', metric: 'Pipeline activity', value: '−1.6% vs. plan' },
      { system: 'Stripe', metric: 'Payment activity', value: 'monitored' },
    ],
    headlineMetric: { value: '$214K', label: 'revenue gap identified' },
    derivedMetrics: [
      { value: '82%', text: 'of the shortfall is tied to **4 overdue enterprise invoices**' },
      { value: '$129K', text: 'is concentrated across **2 customers** already outside their historical payment window' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Pipeline', value: '−1.6% vs. plan' },
        { label: 'Avg. deal value', value: '+2.1%' },
        { label: 'Churn', value: 'unchanged' },
      ],
    },
    interpretation: {
      headline: ['Collections,', 'not demand'],
      support: 'Two accounts represent **60% of the total revenue gap** and require intervention before month-end.',
    },
    priority: { label: 'Priority', text: 'Recover **$129K** from Northline + Beacon' },
    actions: [
      {
        account: 'Northline Manufacturing',
        amount: '$71K',
        amountLabel: 'outstanding',
        detail: '18 days beyond expected payment',
        steps: ['Finance to contact AP today.', 'Escalate if payment date is not confirmed within 24 hours.'],
      },
      {
        account: 'Beacon Supply Co.',
        amount: '$58K',
        amountLabel: 'outstanding',
        detail: '11 days beyond expected payment',
        steps: ['Account Executive to re-engage buyer.', 'Finance has already attempted contact twice.'],
      },
    ],
    owner: { label: 'Owner', name: 'Maya Chen', role: 'VP Finance' },
    supportingOwner: { name: 'Daniel Ross', role: 'Account Executive' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Microsoft Teams', detail: 'Finance Leadership' },
      { system: 'Salesforce', detail: 'Task created' },
      { system: 'NetSuite', detail: 'Records linked' },
    ],
  },
  {
    id: 'customer-health',
    signal: {
      text: 'Enterprise customer usage is down 19% this month.',
      figure: { label: 'Weekly active users', value: '−19%', compare: 'Apex Logistics' },
    },
    sources: [
      { system: 'Product Analytics', metric: 'Weekly active users', value: '−19%' },
      { system: 'Salesforce', metric: 'Renewal', value: '68 days away' },
      { system: 'Zendesk', metric: 'Support volume', value: '+42%' },
    ],
    headlineMetric: { value: '$286K', label: 'ARR account showing accelerated disengagement' },
    derivedMetrics: [
      { value: '−37%', text: 'drop in **executive users**, while support volume rose 42%' },
      { value: '2.4×', text: 'normal resolution time. Usage fell **9 days after 2 tickets** went unresolved' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Weekly active users', value: '−19%' },
        { label: 'Support volume', value: '+42%' },
        { label: 'Renewal', value: '68 days' },
      ],
    },
    interpretation: {
      headline: ['Renewal risk,', 'not low usage'],
      support: 'The decline is concentrated among **decision-makers** and closely follows unresolved implementation issues.',
    },
    priority: { label: 'Priority', text: 'Stabilize **Apex** before renewal enters procurement' },
    actions: [
      {
        account: 'Implementation tickets',
        amount: '2',
        amountLabel: 'unresolved',
        detail: 'Opened 9 days before usage fell',
        steps: ['Resolve both tickets within 48 hours.'],
      },
      {
        account: 'Apex Logistics',
        amount: '$286K',
        amountLabel: 'ARR exposed',
        detail: 'Renewal in 68 days',
        steps: ['Schedule an executive success review this week.', 'Assign Customer Success leadership to the renewal plan.'],
      },
    ],
    owner: { label: 'Owner', name: 'Jordan Ellis', role: 'VP Customer Success' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Slack', detail: 'Customer Success Leadership' },
      { system: 'Salesforce', detail: 'Renewal record updated' },
      { system: 'Jira', detail: 'Issues attached' },
    ],
  },
  {
    id: 'labor-overtime',
    signal: {
      text: 'Labor expense is 14% above budget this month.',
      figure: { label: 'Labor overage', value: '$96K', compare: 'Southeast Operations' },
    },
    sources: [
      { system: 'ADP', metric: 'Labor expense', value: '+14% vs. budget' },
      { system: 'ERP', metric: 'Order volume', value: '+6%' },
      { system: 'Scheduling System', metric: 'Staffing coverage', value: '−21%' },
    ],
    headlineMetric: { value: '$96K', label: 'labor overage isolated' },
    derivedMetrics: [
      { value: '77%', text: 'of the overage ($74K) is **overtime at 6 of 41 locations**' },
      { value: '62%', text: 'of overtime hours fall in the **same recurring 4-hour window**' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Revenue share', value: '18% of region' },
        { label: 'Order volume', value: '+6%' },
        { label: 'Staffing coverage', value: '−21%' },
      ],
    },
    interpretation: {
      headline: ['Scheduling,', 'not demand'],
      support: 'Six locations are **consistently understaffed** during the same operating window. Demand does not explain the overtime.',
    },
    priority: { label: 'Priority', text: 'Reallocate **186 weekly labor hours** across 6 locations' },
    actions: [
      {
        account: '6 locations',
        amount: '186 hrs',
        amountLabel: 'weekly',
        detail: 'Understaffed in the same 4-hour window',
        steps: ['Adjust recurring schedules before the next payroll cycle.'],
      },
      {
        account: 'Overtime exposure',
        amount: '$51K',
        amountLabel: 'per month',
        detail: 'Estimated reduction',
        steps: ['Review manager scheduling compliance after 14 days.'],
      },
    ],
    owner: { label: 'Owner', name: 'Rachel Kim', role: 'Regional COO' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Microsoft Teams', detail: 'Regional Operations' },
      { system: 'Scheduling System', detail: 'Workforce actions attached' },
    ],
  },
  {
    id: 'inventory-stockout',
    signal: {
      text: 'Inventory for SKU-4821 has fallen below target.',
      figure: { label: 'Units on hand', value: '1,940', compare: 'SKU-4821' },
    },
    sources: [
      { system: 'ERP', metric: 'Demand velocity', value: '176 units/day' },
      { system: 'Warehouse Management', metric: 'Current inventory', value: '1,940 units' },
      { system: 'Purchase Orders', metric: 'Inbound shipment', value: '2,200 in 17 days' },
    ],
    headlineMetric: { value: '11 days', label: 'until projected stockout' },
    derivedMetrics: [
      { value: '2,200', text: 'inbound units arrive in 17 days, leaving a **6-day supply gap**' },
      { value: '46%', text: 'of consumption comes from the **three largest customers**' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Revenue', value: '$38K/day' },
        { label: 'Inbound', value: '17 days out' },
        { label: 'Demand', value: '176 units/day' },
      ],
    },
    interpretation: {
      headline: ['Too late,', 'not too little'],
      support: 'Without intervention, **$228K in revenue** is exposed and three strategic accounts face disruption.',
    },
    priority: { label: 'Priority', text: 'Close the **6-day inventory gap**' },
    actions: [
      {
        account: 'Secondary supplier',
        amount: '1,100',
        amountLabel: 'units',
        detail: 'Expedited to cover the gap',
        steps: ['Expedite 1,100 units from the secondary supplier.'],
      },
      {
        account: 'Contracted accounts',
        amount: '$228K',
        amountLabel: 'exposure',
        detail: 'Three largest customers, 46% of use',
        steps: ['Prioritize existing inventory toward contracted accounts.', 'Delay non-contracted replenishment until the inbound shipment arrives.'],
      },
    ],
    owner: { label: 'Owner', name: 'Marcus Lee', role: 'VP Supply Chain' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'ERP', detail: 'Procurement queue' },
      { system: 'Microsoft Teams', detail: 'Supply Chain + Commercial Ops' },
    ],
  },
  {
    id: 'pipeline-quality',
    signal: {
      text: 'Pipeline increased 23% this quarter.',
      figure: { label: 'Total pipeline', value: '$8.4M', compare: '+23% this quarter' },
    },
    sources: [
      { system: 'Salesforce', metric: 'Total pipeline', value: '+23%' },
      { system: 'Gong', metric: 'Deal activity', value: 'stalled 21+ days' },
      { system: 'Marketing Automation', metric: 'Qualified pipeline', value: '+4%' },
    ],
    headlineMetric: { value: '$1.57M', label: 'of pipeline growth is low-confidence' },
    derivedMetrics: [
      { value: '68%', text: 'of new pipeline has **no confirmed economic buyer** or next meeting' },
      { value: '$5.9M', text: 'is **forecastable pipeline**, against $8.4M reported' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Total pipeline', value: '+23%' },
        { label: 'Qualified', value: '+4%' },
        { label: 'Stage movement', value: 'none in 21+ days' },
      ],
    },
    interpretation: {
      headline: ['Volume,', 'not momentum'],
      support: 'Opportunities are being added faster than **credible revenue potential**. Conversion quality has not improved.',
    },
    priority: { label: 'Priority', text: 'Requalify **$1.57M** before the next forecast review' },
    actions: [
      {
        account: 'Stalled opportunities',
        amount: '$1.57M',
        amountLabel: 'to requalify',
        detail: 'No stage movement in 21+ days',
        steps: ['Remove or downgrade stalled opportunities.', 'Require economic buyer confirmation on Stage 3+ deals.'],
      },
      {
        account: 'Executive forecast',
        amount: '$5.9M',
        amountLabel: 'credible',
        detail: 'Rebuilt on qualified pipeline only',
        steps: ['Rebuild the forecast using $5.9M credible pipeline.'],
      },
    ],
    owner: { label: 'Owner', name: 'Alex Morgan', role: 'CRO' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Salesforce', detail: 'Forecast review' },
      { system: 'Slack', detail: 'Revenue Leadership' },
    ],
  },
  {
    id: 'margin-vendor',
    signal: {
      text: 'Gross margin declined 3.7 points this quarter.',
      figure: { label: 'Gross margin', value: '−3.7 pts', compare: 'Commercial Services' },
    },
    sources: [
      { system: 'ERP', metric: 'Gross margin', value: '−3.7 pts' },
      { system: 'Accounts Payable', metric: 'Primary vendor cost', value: '+13.4%' },
      { system: 'Procurement Platform', metric: 'Contract escalator', value: '5% annual cap' },
    ],
    headlineMetric: { value: '$412K', label: 'quarterly margin erosion identified' },
    derivedMetrics: [
      { value: '71%', text: 'of the erosion ($291K) is **increased spend across two vendor categories**' },
      { value: '5%', text: 'contracted annual cap, while the primary vendor raised prices **13.4%**' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Customer pricing', value: 'stable' },
        { label: 'Labor utilization', value: 'within 1.2%' },
        { label: 'Product mix', value: 'unchanged' },
      ],
    },
    interpretation: {
      headline: ['Supplier cost,', 'not operations'],
      support: 'One vendor’s current pricing appears **inconsistent with contracted escalation terms**.',
    },
    priority: { label: 'Priority', text: 'Review **$184K** in potentially excess vendor charges' },
    actions: [
      {
        account: 'Primary vendor',
        amount: '$184K',
        amountLabel: 'under review',
        detail: '+13.4% vs. a 5% contract cap',
        steps: ['Validate pricing against the master service agreement.', 'Initiate renegotiation if the discrepancy is confirmed.'],
      },
      {
        account: 'Discretionary spend',
        amount: 'Frozen',
        amountLabel: 'pending review',
        detail: 'New spend with this vendor',
        steps: ['Freeze new discretionary spend pending review.'],
      },
    ],
    owner: { label: 'Owner', name: 'Olivia Hart', role: 'CFO' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Microsoft Teams', detail: 'Finance + Procurement' },
      { system: 'Accounts Payable', detail: 'Contract and transactions attached' },
    ],
  },
  {
    id: 'location-execution',
    signal: {
      text: 'Location 17 is 12% below revenue plan.',
      figure: { label: 'Monthly revenue variance', value: '$83K', compare: 'Charlotte North' },
    },
    sources: [
      { system: 'POS', metric: 'Conversion rate', value: '−9.6%' },
      { system: 'Labor Scheduling', metric: 'Manager coverage', value: 'lowest in region' },
      { system: 'Customer Reviews', metric: 'Evening sentiment', value: '−18%' },
    ],
    headlineMetric: { value: '$83K', label: 'monthly revenue variance' },
    derivedMetrics: [
      { value: '64%', text: 'of the sales gap falls in the **weekday 4–8 PM shift**' },
      { value: '−18%', text: 'review sentiment in the same hours, as **conversion fell 9.6%**' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Traffic', value: '−2%' },
        { label: 'Avg. transaction', value: '−1%' },
        { label: 'Evening sentiment', value: '−18%' },
      ],
    },
    interpretation: {
      headline: ['Execution,', 'not traffic'],
      support: 'Performance drops in **one recurring shift window**, exactly when management coverage is lowest.',
    },
    priority: { label: 'Priority', text: 'Correct **weekday evening** operations' },
    actions: [
      {
        account: 'Weekday 4–8 PM',
        amount: '14 days',
        amountLabel: 'added coverage',
        detail: 'Manager coverage lowest in region',
        steps: ['Add manager coverage from 4–8 PM for 14 days.', 'Review staffing and customer wait times daily.'],
      },
      {
        account: 'Charlotte North',
        amount: '$53K',
        amountLabel: 'per month',
        detail: 'Estimated revenue opportunity',
        steps: ['Reassess conversion after two operating weeks.'],
      },
    ],
    owner: { label: 'Owner', name: 'Nina Patel', role: 'Regional VP Operations' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Operations Dashboard', detail: 'Priority Queue' },
      { system: 'Microsoft Teams', detail: 'Task assigned to District Manager' },
    ],
  },
  {
    id: 'vendor-continuity',
    signal: {
      text: 'Supplier delivery times are increasing.',
      figure: { label: 'Average delivery time', value: '+31%', compare: 'Denton Components' },
    },
    sources: [
      { system: 'Supplier Scorecards', metric: 'On-time fulfillment', value: '94% → 76%' },
      { system: 'ERP', metric: 'Dependent orders', value: '$1.8M open' },
      { system: 'Accounts Payable', metric: 'Late-payment flags', value: '3 invoices' },
    ],
    headlineMetric: { value: '$1.8M', label: 'in open orders depend on one supplier' },
    derivedMetrics: [
      { value: '38%', text: 'of production volume runs through **Denton Components**' },
      { value: '11%', text: 'equivalent **secondary capacity** currently available' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Delivery time', value: '+31% in 8 weeks' },
        { label: 'On-time', value: '94% → 76%' },
        { label: 'Late-payment flags', value: '3 invoices' },
      ],
    },
    interpretation: {
      headline: ['Dependency,', 'not just delays'],
      support: 'Delivery and **payment irregularities** are rising together at a supplier with limited replacement capacity.',
    },
    priority: { label: 'Priority', text: 'Reduce **Denton dependency** before continuity is impacted' },
    actions: [
      {
        account: 'Top 3 components',
        amount: '11%',
        amountLabel: 'backup capacity',
        detail: 'Secondary capacity available today',
        steps: ['Secure secondary capacity for the top 3 dependent components.'],
      },
      {
        account: 'Denton Components',
        amount: '$1.8M',
        amountLabel: 'open orders',
        detail: 'On-time fulfillment 94% → 76%',
        steps: ['Request a supplier operating review this week.', 'Cap new incremental volume until service levels normalize.'],
      },
    ],
    owner: { label: 'Owner', name: 'David Brooks', role: 'COO' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Slack', detail: 'Executive Operations' },
      { system: 'Procurement Platform', detail: 'Risk record created' },
    ],
  },
  {
    id: 'portfolio-cac',
    signal: {
      text: 'Three portfolio companies reported rising CAC.',
      figure: { label: 'Average CAC increase', value: '+22%', compare: '3 of 12 companies' },
    },
    sources: [
      { system: 'Portfolio ERP Feeds', metric: 'Customer acquisition cost', value: '+22% average' },
      { system: 'Salesforce · HubSpot', metric: 'Lead-to-opportunity', value: '−27%' },
      { system: 'Ad Platforms', metric: 'Paid search spend', value: '+31%' },
    ],
    headlineMetric: { value: '$318K', label: 'estimated excess spend per quarter' },
    derivedMetrics: [
      { value: '74%', text: 'of incremental spend runs through the **same two paid channels**' },
      { value: '+18%', text: 'lead volume, while **lead-to-opportunity conversion fell 27%**' },
    ],
    validation: {
      label: 'Also checked',
      items: [
        { label: 'Companies', value: '3 of 12' },
        { label: 'Paid search', value: '+31%' },
        { label: 'Lead volume', value: '+18%' },
      ],
    },
    interpretation: {
      headline: ['Shared issue,', 'not three'],
      support: 'Lead quality has deteriorated across the **same channels** in multiple businesses.',
    },
    priority: { label: 'Priority', text: 'Run **one portfolio-wide** paid acquisition review' },
    actions: [
      {
        account: '3 operating companies',
        amount: '$318K',
        amountLabel: 'per quarter',
        detail: 'Potential savings',
        steps: ['Audit campaign targeting across all 3 companies.', 'Compare agency and channel overlap across the portfolio.'],
      },
      {
        account: 'Two paid channels',
        amount: '74%',
        amountLabel: 'of new spend',
        detail: 'Lowest-converting segments',
        steps: ['Reallocate spend away from lowest-converting segments.'],
      },
    ],
    owner: { label: 'Owner', name: 'Portfolio Growth Partner', role: 'Supported by 3 marketing leads' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Wake', detail: 'Portfolio Priority Feed' },
      { system: 'Company CRMs', detail: 'Summaries delivered' },
    ],
  },
  {
    id: 'expense-monitor',
    signal: {
      text: 'Operating expenses increased 9% this month.',
      figure: { label: 'Monthly expense increase', value: '$147K', compare: 'Evercrest Services' },
    },
    sources: [
      { system: 'ERP', metric: 'Operating expenses', value: '+9%' },
      { system: 'Payroll', metric: 'New-market hiring', value: '$64K' },
      { system: 'Budget Model', metric: 'Project budgets', value: 'within plan' },
    ],
    headlineMetric: { value: '$147K', label: 'monthly expense increase identified' },
    derivedMetrics: [
      { value: '81%', text: '($119K) is tied to **previously approved expansion initiatives**' },
      { value: '+1.3%', text: 'in **core operating expenses**. No material variance identified.' },
    ],
    validation: {
      label: 'Within approved budgets',
      items: [
        { label: 'New-market hiring', value: '$64K' },
        { label: 'Contractors', value: '$31K' },
        { label: 'Facility launch', value: '$24K' },
      ],
    },
    interpretation: {
      headline: ['Planned,', 'not overspend'],
      support: 'The variance is driven by **planned growth investments**, not deterioration in operating discipline.',
    },
    priority: { label: 'Priority', text: '**No action required.** Continue monitoring against expansion milestones.' },
    actions: [
      {
        account: 'Operating spend',
        amount: '>5%',
        amountLabel: 'over plan',
        detail: 'Triggers the next review',
        steps: ['Next review opens automatically if crossed.'],
      },
      {
        account: 'Launch schedule',
        amount: '>14 days',
        amountLabel: 'slip',
        detail: 'Triggers the next review',
        steps: ['Next review opens automatically if crossed.'],
      },
    ],
    owner: { label: 'Owner', name: 'No executive escalation', role: 'Status: Monitor' },
    deliveryLabel: 'Delivered',
    deliveryChannels: [
      { system: 'Wake', detail: 'Executive Feed' },
    ],
  },
];
