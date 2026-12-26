import jwt from 'jsonwebtoken'

function checkToken (req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json("Missing token");

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json("Token invalid or expired");
    req.userId = decoded;
    next();
  });
}

export default checkToken

