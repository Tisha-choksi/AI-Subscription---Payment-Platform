import { Role } from '@subflow/database';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: Role;
}
