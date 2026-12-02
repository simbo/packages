import type { Artwork } from '../artwork/artwork.types.ts';

import type { Theme } from './primer.types.ts';

/**
 * The positions of a project on the brand ([system](../../docs/system.md)).
 */
export type Position = 'branded' | 'generic';

/**
 * What a social preview shows of a project.
 */
export interface Project {
  /**
   * The name as in the title of its README, such as `Simbo’s Packages`.
   */
  name: string;

  /**
   * The description of the repository.
   */
  description: string;

  /**
   * The address without protocol, such as `github.com/simbo/packages`.
   */
  address: string;
}

/**
 * The look of a social preview.
 */
export interface PreviewStyle {
  position: Position;

  /**
   * The theme of a generic preview.
   */
  theme?: Theme;

  /**
   * The lockup in the corner of a generic preview, to compare variants.
   */
  lockup?: { height: number; inset: number; free: number };
}

/**
 * A branded title as path data, with its extents.
 */
export interface BrandedTitle {
  symbol: string;
  name: string;
  viewBox: Artwork['viewBox'];

  /**
   * Where the name starts.
   */
  textX: number;
}

/**
 * The tones of the lockup on an independent project's own design: ink or light by the
 * ground, on pictures also white, never C44, with a contrast of at least 3:1
 * ([artwork](../../docs/artwork.md#colors)).
 */
export type CornerTone = 'ink' | 'light' | 'white';
