import { useState } from "react";

/**
 * What an avatar shows: the person's photo, or their initials when there is none or it does not
 * load. The photo is decorative (`alt=""`): the name always stands next to it. The cards wrap it in
 * their own frame.
 */
export function AvatarFace({ photo, initials }: { photo: string | undefined; initials: string }) {
  // The address that failed, so that another photo (the avatar now shows someone else) is tried.
  const [failed, setFailed] = useState<string>();
  return photo && photo !== failed ? (
    <img src={photo} alt="" loading="lazy" decoding="async" onError={() => setFailed(photo)} />
  ) : (
    initials
  );
}
