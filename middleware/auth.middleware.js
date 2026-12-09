const jwt = require("jsonwebtoken");

const auth_middleware =(req,res,next)=>{
    try{
        const cookieToken = req.cookies && req.cookies.token;
        const authorization = req.headers.authorization;
        const bearerToken = authorization && authorization.startsWith('Bearer ')
            ? authorization.slice(7)
            : null;
        const token = cookieToken || bearerToken;
        if(!token)
        {
            return res.status(401).json({
                message:"Access denied,please login first"
            });
        }
        const decoded=jwt.verify(token,process.env.JWT_SECRET);
        req.user=decoded;
        next();
    }
    catch(error)
    {
        console.error("Authentication Error:",error.message);
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}


module.exports=auth_middleware;
