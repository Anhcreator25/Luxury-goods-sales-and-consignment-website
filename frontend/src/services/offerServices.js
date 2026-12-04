import axiosClient from './axiosClient';

export const offerServices = {
  // Send a new price offer (Buyer)
  createOffer: (data) => {
    return axiosClient.post('/offers', data);
  },

  // Get offers received by seller (Seller)
  getReceivedOffers: () => {
    return axiosClient.get('/offers/received');
  },

  // Get offers sent by buyer (Buyer)
  getSentOffers: () => {
    return axiosClient.get('/offers/sent');
  },

  // Accept or reject an offer (Seller)
  respondOffer: (offerId, action) => {
    return axiosClient.patch(`/offers/${offerId}/respond`, { action });
  },
};
