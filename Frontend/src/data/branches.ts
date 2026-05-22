export type LeaseStatus = "Active" | "Historical"
export type BranchStatus = "Active" | "Inactive"

export type BranchLease = {
  leaseNo: string
  lessor: string
  startDate: string
  endDate: string
  monthlyRent: string
  status: LeaseStatus
}

export type Branch = {
  id: number
  oracleCode: string
  name: string
  lessee: string
  region: string
  status: BranchStatus
  paymentSummary: {
    totalMonthlyRent: string
    totalLeaseLiability: string
    rouAssetValue: string
    nextPaymentDue: string
  }
  leases: BranchLease[]
}

export const branchData: Branch[] = []

// export const branchData: Branch[] = [
//   {
//     id: "br-001",
//     oracleCode: "OR-1001",
//     name: "Colombo Central Branch",
//     lessee: "IFRS Holdings",
//     region: "Western",
//     status: "Active",
//     paymentSummary: {
//       totalMonthlyRent: "LKR 2,450,000",
//       totalLeaseLiability: "LKR 68,400,000",
//       rouAssetValue: "LKR 72,150,000",
//       nextPaymentDue: "2026-06-05",
//     },
//     leases: [
//       {
//         leaseNo: "LCB-2023-11",
//         lessor: "Union Properties",
//         startDate: "2023-01-01",
//         endDate: "2028-12-31",
//         monthlyRent: "LKR 1,250,000",
//         status: "Active",
//       },
//       {
//         leaseNo: "LCB-2024-02",
//         lessor: "Nimbus Realty",
//         startDate: "2024-03-01",
//         endDate: "2029-02-28",
//         monthlyRent: "LKR 1,200,000",
//         status: "Active",
//       },
//       {
//         leaseNo: "LCB-2019-04",
//         lessor: "Harbor Estates",
//         startDate: "2019-05-01",
//         endDate: "2024-04-30",
//         monthlyRent: "LKR 980,000",
//         status: "Historical",
//       },
//     ],
//   },
//   {
//     id: "br-002",
//     oracleCode: "OR-1054",
//     name: "Kandy City Branch",
//     lessee: "IFRS Holdings",
//     region: "Central",
//     status: "Active",
//     paymentSummary: {
//       totalMonthlyRent: "LKR 1,180,000",
//       totalLeaseLiability: "LKR 31,200,000",
//       rouAssetValue: "LKR 33,000,000",
//       nextPaymentDue: "2026-05-28",
//     },
//     leases: [
//       {
//         leaseNo: "KDY-2022-06",
//         lessor: "Greenfield Assets",
//         startDate: "2022-07-01",
//         endDate: "2027-06-30",
//         monthlyRent: "LKR 780,000",
//         status: "Active",
//       },
//       {
//         leaseNo: "KDY-2023-08",
//         lessor: "Central Realty",
//         startDate: "2023-09-01",
//         endDate: "2028-08-31",
//         monthlyRent: "LKR 400,000",
//         status: "Active",
//       },
//       {
//         leaseNo: "KDY-2018-03",
//         lessor: "Highlands Trust",
//         startDate: "2018-04-01",
//         endDate: "2023-03-31",
//         monthlyRent: "LKR 320,000",
//         status: "Historical",
//       },
//     ],
//   },
//   {
//     id: "br-003",
//     oracleCode: "OR-1107",
//     name: "Galle Harbour Branch",
//     lessee: "IFRS Marine",
//     region: "Southern",
//     status: "Inactive",
//     paymentSummary: {
//       totalMonthlyRent: "LKR 620,000",
//       totalLeaseLiability: "LKR 0",
//       rouAssetValue: "LKR 0",
//       nextPaymentDue: "--",
//     },
//     leases: [
//       {
//         leaseNo: "GAL-2017-02",
//         lessor: "Seaside Realty",
//         startDate: "2017-02-01",
//         endDate: "2022-01-31",
//         monthlyRent: "LKR 620,000",
//         status: "Historical",
//       },
//     ],
//   },
//   {
//     id: "br-004",
//     oracleCode: "OR-1142",
//     name: "Jaffna Regional Branch",
//     lessee: "IFRS Holdings",
//     region: "Northern",
//     status: "Active",
//     paymentSummary: {
//       totalMonthlyRent: "LKR 980,000",
//       totalLeaseLiability: "LKR 18,900,000",
//       rouAssetValue: "LKR 20,400,000",
//       nextPaymentDue: "2026-06-02",
//     },
//     leases: [
//       {
//         leaseNo: "JAF-2021-09",
//         lessor: "Northern Estates",
//         startDate: "2021-10-01",
//         endDate: "2026-09-30",
//         monthlyRent: "LKR 620,000",
//         status: "Active",
//       },
//       {
//         leaseNo: "JAF-2024-03",
//         lessor: "Crown Properties",
//         startDate: "2024-04-01",
//         endDate: "2029-03-31",
//         monthlyRent: "LKR 360,000",
//         status: "Active",
//       },
//       {
//         leaseNo: "JAF-2016-01",
//         lessor: "Northline Holdings",
//         startDate: "2016-01-01",
//         endDate: "2021-12-31",
//         monthlyRent: "LKR 290,000",
//         status: "Historical",
//       },
//     ],
//   },
//   {
//     id: "br-005",
//     oracleCode: "OR-1199",
//     name: "Batticaloa Bay Branch",
//     lessee: "IFRS Coastal",
//     region: "Eastern",
//     status: "Inactive",
//     paymentSummary: {
//       totalMonthlyRent: "LKR 540,000",
//       totalLeaseLiability: "LKR 0",
//       rouAssetValue: "LKR 0",
//       nextPaymentDue: "--",
//     },
//     leases: [
//       {
//         leaseNo: "BAT-2018-05",
//         lessor: "Bayfront Realty",
//         startDate: "2018-06-01",
//         endDate: "2023-05-31",
//         monthlyRent: "LKR 540,000",
//         status: "Historical",
//       },
//     ],
//   },
// ]
