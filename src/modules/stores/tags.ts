/** Cache tags for public store data. Invalidate these whenever a seller edits. */
export const storeTag = (handle: string) => `store:${handle}`;

/** The public list of stores shown on the home page. */
export const storeDirectoryTag = "stores:directory";
