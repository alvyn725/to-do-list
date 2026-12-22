import jwt from 'jsonwebtoken'

function checkToken (req, res, next) {
  const authHeader = req.header('authorization');
  if (!authHeader) return res.status(401).json("Missing authentication header");

  const token = authHeader?.split(" ")[1];
  if (!token) return res.status(401).json("Missing token");

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json("Token invalid or expired");
    req.userId = decoded.userId;
    next();
  });
}

export default checkToken

