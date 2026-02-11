const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = {
  // Pull all requests from SQL
  getRequests: async () => {
    try {
      const res = await fetch(`${BASE_URL}/requests`);
      return res.ok ? await res.json() : [];
    } catch (e) {
      console.error("SQL Fetch Error:", e);
      return [];
    }
  },

  // Pull all partners from SQL
  getPartners: async () => {
    try {
      const res = await fetch(`${BASE_URL}/partners`);
      return res.ok ? await res.json() : [];
    } catch (e) {
      console.error("SQL Fetch Error:", e);
      return [];
    }
  },

  // Push new partner to SQL
  createPartner: async (partnerData: any) => {
    try {
      const res = await fetch(`${BASE_URL}/partners`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(partnerData)
      });
      return res.ok ? await res.json() : null;
    } catch (e) {
      console.error("SQL Create Error:", e);
      return null;
    }
  },

  // Push status update to SQL
  updateRequestStatus: async (id: string, status: string, partnerName: string) => {
    try {
      const res = await fetch(`${BASE_URL}/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, assignedPartnerName: partnerName })
      });
      return res.ok;
    } catch (e) {
      console.error("SQL Update Error:", e);
      return false;
    }
  },
  createRequest: async (requestData: any) => {
    try {
      const res = await fetch(`${BASE_URL}/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      });
      return res.ok ? await res.json() : null;
    } catch (e) {
      console.error("SQL Post Error:", e);
      return null;
    }
  },
};
