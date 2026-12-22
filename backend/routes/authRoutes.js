import googleAuth from 'google-auth-library';
import jwt from 'jsonwebtoken'
import { db } from '../src/prisma/db.ts'
await db.connect({ url: process.env.DATABASE_URL })

import express from 'express'

const router = express.Router();
const client = new googleAuth.OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/googleToken', async (req, res) => {
  const googleToken = req.body.token;
  if (!googleToken) return res.status(401).json('Unauthenticated');
  try {
    const verify = await client.verifyIdToken({
      idToken: googleToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    })
    
    const payload = verify.getPayload() // fields that are important: sub (unique person id), name, picture, given_name, family_name, email, email_verified 
    const payloadDestructured = {
      sub: payload.sub,
      email: payload.email,
      email_verified: payload.email_verified,
      name: payload.name,
      givenName: payload.given_name,
      familyName: payload.family_name,
      picture: payload.picture,
    };
    
    const token = jwt.sign(payloadDestructured, process.env.JWT_SECRET)
    const userInfo = await db.orm.public.User.where({googleId: payloadDestructured.sub}).first()
    const userRegistered = userInfo ? true : false;
    
    if (userRegistered && userInfo.deleted === false) {
      const activeTasks = await db.orm.public.Task.where({userId: userInfo.id}).all();
      res.status(200).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'User logged in.', activeTasks})
    } else if (userRegistered && userInfo.deleted === true) {
      const activeTasks = await db.orm.public.Task.where({userId: userInfo.id}).all();
      res.status(200).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'User was deleted. Restore available', tasks: activeTasks})
    } else if (!userRegistered) {
      await db.orm.public.User.create({
        username: payloadDestructured.name,
        userPicture: payloadDestructured.picture,
        googleId: payloadDestructured.sub,
        email: payloadDestructured.email,
        emailVerified: payloadDestructured.email_verified
      })
      res.status(201).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*308*1000}).json({message: 'User created'})
    }

  } catch (err) {
    console.log(err)
    res.status(500).json('Server error')
  }
});

export default router