export const siteConfig = {
  appName: "WebDoctor",
  appTagline: "Mavronex Website Health Checker",
  companyName: "Mavronex Solutions",
  companyLocation: "Bangladesh",
  // নিচের লিংকগুলো আপনার আসল Mavronex লিংক দিয়ে পরিবর্তন করুন (Replace with your real links)
  links: {
    facebook: "https://facebook.com/YOUR_MAVRONEX_PAGE",
    whatsapp: "https://wa.me/8801XXXXXXXXX?text=%E0%A6%B9%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B2%E0%A7%8B%20Mavronex!%20%E0%A6%86%E0%A6%AE%E0%A6%BF%20WebDoctor%20%E0%A6%A6%E0%A6%BF%E0%A7%9F%E0%A7%87%20%E0%A6%86%E0%A6%AE%E0%A6%BE%E0%A6%B0%20%E0%A6%93%E0%A7%9F%E0%A7%87%E0%A6%AC%E0%A6%B8%E0%A6%BE%E0%A6%87%E0%A6%9F%20%E0%A6%9A%E0%A7%87%E0%A6%95%20%E0%A6%95%E0%A6%B0%E0%A7%87%E0%A6%9B%E0%A6%BF%E0%A5%A4%20%E0%A6%B8%E0%A6%AE%E0%A6%B8%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%97%E0%A7%81%E0%A6%B2%E0%A7%8B%20%E0%A6%A0%E0%A6%BF%E0%A6%95%20%E0%A6%95%E0%A6%B0%E0%A6%A4%E0%A7%87%20%E0%A6%9A%E0%A6%BE%E0%A6%87%E0%A5%A4",
    website: "https://web-doctor-rho.vercel.app",
  },
  limits: {
    checksPerIpPerHour: 5,
    leadsPerIpPerHour: 10,
    adminLoginsPerIpPer15Min: 10,
    externalFetchTimeoutMs: 12000,
    pageSpeedTimeoutMs: 32000,
    aiTimeoutMs: 10000,
  },
} as const;
