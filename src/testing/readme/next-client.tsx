"use client";

import { type FamilyInput, FamilyTree, type Person } from "@enikakis99/family-tree";
import { useEffect, useState } from "react";

// A person's page is /people/<id>.
const href = (id: string) => `/people/${encodeURIComponent(id)}`;

/** The id in a person's address, or null on any other page. */
function idIn(path: string): string | null {
  const id = /^\/people\/([^/]+)$/.exec(path)?.[1];
  return id === undefined ? null : decodeURIComponent(id);
}

// What a server component can pass: data, no functions.
type Props = { data: FamilyInput<Person>; id: string };

export function FamilyView({ data, id }: Props) {
  const [focus, setFocus] = useState(id);

  // The address says who is in the middle: when the view mounts, and on back and forward.
  useEffect(() => {
    const read = () => {
      const shown = idIn(location.pathname);
      if (shown !== null) setFocus(shown);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  // A new address, and the person in the middle at once, so the avatars glide.
  const onOpen = (next: string) => {
    history.pushState(null, "", href(next));
    setFocus(next);
  };

  return <FamilyTree data={data} focus={focus} href={href} onOpen={onOpen} />;
}
