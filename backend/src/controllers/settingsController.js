const Settings = require('../models/Settings');
const asyncHandler = require('../utils/asyncHandler');

const KEY = 'company';

const DEFAULT_PAYMENT_METHODS = ['mobile money', 'bank transfer'];

const publicFields = (settings) => ({
  companyName: settings?.companyName || 'IN PAINT & BUILD LTD',
  tagline: settings?.tagline || 'From foundation to final color',
  phone: settings?.phone || '',
  email: settings?.email || '',
  address: settings?.address || '',
  aboutText: settings?.aboutText || '',
  acceptedPaymentMethods:
    settings?.acceptedPaymentMethods?.length > 0
      ? settings.acceptedPaymentMethods
      : DEFAULT_PAYMENT_METHODS,
  mobileMoneyProvider: settings?.mobileMoneyProvider || '',
  mobileMoneyNumber: settings?.mobileMoneyNumber || '',
  bankName: settings?.bankName || '',
  bankAccountName: settings?.bankAccountName || '',
  bankAccountNumber: settings?.bankAccountNumber || '',
});

const getSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOne({ key: KEY });
  res.json({ settings: publicFields(settings) });
});

const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOne({ key: KEY });
  const {
    companyName,
    tagline,
    phone,
    email,
    address,
    acceptedPaymentMethods,
    mobileMoneyProvider,
    mobileMoneyNumber,
    bankName,
    bankAccountName,
    bankAccountNumber,
  } = publicFields(settings);
  res.json({
    settings: {
      companyName,
      tagline,
      phone,
      email,
      address,
      acceptedPaymentMethods,
      mobileMoneyProvider,
      mobileMoneyNumber,
      bankName,
      bankAccountName,
      bankAccountNumber,
    },
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOneAndUpdate(
    { key: KEY },
    { $set: { ...req.body, key: KEY } },
    { new: true, upsert: true, runValidators: true }
  );
  res.json({ settings: publicFields(settings) });
});

module.exports = { getSettings, getPublicSettings, updateSettings };
