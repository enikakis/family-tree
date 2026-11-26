/**
 * What an avatar shows: the person's photo, or their initials when there is none. The photo is
 * decorative (`alt=""`): the name always stands next to it. The cards wrap it in their own frame.
 */
export function AvatarFace({ photo, initials }: { photo: string | undefined; initials: string }) {
  return photo ? <img src={photo} alt="" loading="lazy" decoding="async" /> : initials;
}
