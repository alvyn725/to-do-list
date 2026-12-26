import googleAuth from 'google-auth-library';
import jwt from 'jsonwebtoken'
import express from 'express'
import { db } from '../../database/todo-app/src/prisma/db.ts';
import { randomUUIDv7 } from 'node:crypto';

const router = express.Router();
const client = new googleAuth.OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/googleToken', async (req, res) => {
  // Check for guest user token
  let guestId = '';
  let guestAccount = null;

  let guestSignedIn = false;
  let googleSignedIn = false;
  let googleAccount = null;

  let payloadDestructured = '';

  const guestToken = req.cookies?.token
  if (guestToken) {
    try {
      // If guest token is present
      guestId = jwt.verify(guestToken, process.env.JWT_SECRET);
      guestAccount = await db.orm.public.User.where({id: guestId}).first()
      if (!guestId || !guestAccount) throw new Error
      if (!guestAccount.guestSecret || guestAccount.googleId || guestAccount.deleted) throw new Error()
      guestSignedIn = true
    } catch (error) {
      // If guest token is present but no account or token invalid
      guestId = null;
    }
  } else {
    // If no guest token
    guestId = null;
  }
  
  // Verify Google account
  try {
    const googleToken = req.body?.token;
    if (!googleToken) throw new Error();
    const verifyGoogleSignin = await client.verifyIdToken({
      idToken: googleToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    })
  
    const payload = verifyGoogleSignin.getPayload() // fields that are important: sub (unique person id), name, picture, given_name, family_name, email, email_verified 
    payloadDestructured = {
      sub: payload.sub,
      email: payload.email,
      email_verified: payload.email_verified,
      name: payload.name,
      givenName: payload.given_name,
      familyName: payload.family_name,
      picture: payload.picture,
    };
  } catch (error) {
    return res.status(401).json({ error: "Google Account unverified" })
  }

  googleSignedIn = true;
  googleAccount = await db.orm.public.User.where({googleId: payloadDestructured.sub}).first();

  // Merge guest and google account
  if (guestSignedIn && googleSignedIn) {
    if (googleAccount) {
      await db.orm.public.Task.where({userId: guestId}).updateAll({userId: googleAccount.id})
      const guestCoins = Number(guestAccount.coins) || 0;
      const googleCoins = Number(googleAccount.coins) || 0;
      await db.orm.public.User.where({id: googleAccount.id}).updateAll({coins: guestCoins + googleCoins});
      
      if (googleAccount.deleted) await db.orm.public.User.where({id: googleAccount.id}).updateAll({deleted: false, deletedAt: null});
      if (guestAccount.isPro || googleAccount.isPro) await db.orm.public.User.where({id: googleAccount.id}).updateAll({isPro: true});
      await db.orm.public.User.where({id: guestId}).updateAll({deleted: true, deletedAt: new Date(), guestSecret: null})

      const token = jwt.sign(googleAccount.id, process.env.JWT_SECRET);
      return res.status(200).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'Guest and Google Account merged', clearGuestSecret: true})
    } else {
      await db.orm.public.User.where({id: guestId}).updateAll({
        googleId: payloadDestructured.sub,
        email: payloadDestructured.email,
        emailVerified: Boolean(payloadDestructured.email_verified),
        username: payloadDestructured.name,
        userPicture: payloadDestructured.picture ?? null,
        guestSecret: null,
      });
      googleAccount = guestAccount
      const token = jwt.sign(googleAccount.id, process.env.JWT_SECRET);
      return res.status(200).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'Guest and Google Account merged', clearGuestSecret: true})
    }
  } else if (!guestSignedIn && googleSignedIn) {
    if (googleAccount) {
      if (googleAccount.deleted) await db.orm.public.User.where({id: googleAccount.id}).updateAll({deleted: false, deletedAt: null});
      const token = jwt.sign(googleAccount.id, process.env.JWT_SECRET);
      return res.status(200).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'Google Account logged in'})
    } else {
      googleAccount = await db.orm.public.User.create({
        googleId: payloadDestructured.sub,
        email: payloadDestructured.email,
        emailVerified: Boolean(payloadDestructured.email_verified),
        username: payloadDestructured.name,
        userPicture: payloadDestructured.picture ?? null,
        guestSecret: null,
      })

      const token = jwt.sign(googleAccount.id, process.env.JWT_SECRET);
      return res.status(200).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'Google Account created'})
    }
  } else {
    return res.status(401).json({ error: "Google Account unverified" })
  }
})

router.post('/guest', async (req, res) => {
  try {
    const guestSecret = req.body.guestSecret;
    const user = await db.orm.public.User.where({guestSecret, deleted: false}).first()
  
    if (!guestSecret || !user) {
      let username = 'user';
      for (let i = 0; i < 14; i++) {
        username += Math.floor(Math.random() * 10)
      }
  
      const newUser = await db.orm.public.User.create ({
        username: username,
        guestSecret: randomUUIDv7()
      })
      const token = jwt.sign(newUser.id, process.env.JWT_SECRET)
      return res.status(201).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'Guest account made successfully', guestSecret: newUser.guestSecret})
    } else {
      const token = jwt.sign(user.id, process.env.JWT_SECRET)
      return res.status(200).cookie('token', token, {httpOnly: true, sameSite: 'lax', maxAge: 60*60*24*30*1000}).json({message: 'Guest account logged in', guestSecret})
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({error: "Internal Server Error"})
  }
})

export default router