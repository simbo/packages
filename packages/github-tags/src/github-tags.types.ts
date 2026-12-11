/**
 * A tag of a repository, resolved to the commit it points to.
 */
export interface TagInfo {
  /**
   * The tag name, such as `v1.2.3`.
   */
  name: string;

  /**
   * The SHA of the commit the tag points to, after following annotated tags.
   */
  commit: string;

  /**
   * Whether the tag is an annotated tag object; `false` for a lightweight tag.
   */
  annotated: boolean;

  /**
   * The message of an annotated tag without trailing line breaks; missing for
   * a lightweight tag.
   */
  message?: string;
}

/**
 * A tag to create.
 */
export interface CreateTagOptions {
  /**
   * The tag name, such as `v1.2.3`.
   */
  tag: string;

  /**
   * The SHA of the commit the tag points to.
   */
  commit: string;

  /**
   * The message of an annotated tag; without a message, the tag is a
   * lightweight tag.
   */
  message?: string;
}

/**
 * A tag to create or move.
 */
export interface MoveTagOptions extends CreateTagOptions {
  /**
   * Whether the tag exists already, as read before with `readTag()`.
   */
  exists: boolean;
}

/**
 * The result of `createTag()`: whether the tag was created or existed already
 * as requested.
 */
export type CreateTagResult = 'created' | 'exists';

/**
 * Why a tag cannot be read or created.
 */
export type GitHubTagErrorReason = 'not-a-commit' | 'conflict' | 'not-allowed';
