import type { Request, Response } from "express";
import * as authService from "./auth.service";

export async function signupHandler(req: Request, res: Response) {
  const result = await authService.signup(req.body);
  res.status(201).json(result);
}

export async function loginHandler(req: Request, res: Response) {
  const result = await authService.login(req.body);
  res.json(result);
}

export async function forgotPasswordHandler(req: Request, res: Response) {
  await authService.requestPasswordReset(req.body);
  res.json({ message: "If that email is registered, a reset link has been sent." });
}

export async function resetPasswordHandler(req: Request, res: Response) {
  await authService.resetPassword(req.body);
  res.json({ message: "Password updated. You can now log in." });
}

export async function meHandler(req: Request, res: Response) {
  const user = await authService.getMe(req.user!.id);
  res.json({ user });
}

export async function updateProfileHandler(req: Request, res: Response) {
  const user = await authService.updateProfile(req.user!.id, req.body);
  res.json({ user });
}

export async function changePasswordHandler(req: Request, res: Response) {
  await authService.changePassword(req.user!.id, req.body);
  res.json({ message: "Password updated." });
}
