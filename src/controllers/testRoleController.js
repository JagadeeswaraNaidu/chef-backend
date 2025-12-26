export const customerOnly = (req, res) => {
  res.json({ success: true, message: "Customer access granted" });
};

export const homemakerOnly = (req, res) => {
  res.json({ success: true, message: "HomeMaker access granted" });
};

export const driverOnly = (req, res) => {
  res.json({ success: true, message: "Driver access granted" });
};
