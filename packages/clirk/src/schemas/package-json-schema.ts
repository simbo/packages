import { nonEmptyStringSchema } from '@simbo/zodpak';
import { z } from 'zod';

export const packageJsonSchema = z.looseObject({
  name: nonEmptyStringSchema,
  version: nonEmptyStringSchema,
});
