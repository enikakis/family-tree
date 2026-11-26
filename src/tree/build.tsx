import type { Person } from "@enikakis99/kinship";
import type { ReactNode } from "react";
import type { UnionRecord } from "../family";
import { descendantsFitAsTree, unionGroups } from "../layout";
import { ancestors } from "./ancestors";
import { type BuildInput, createBuilder, type Link } from "./builder";
import { descendants } from "./descendants";
import { focusCard } from "./focus";
import { siblings } from "./siblings";

/**
 * The cards of one person's tree, the lines to draw between them once they are on the page, and
 * whether the descendants branch out as a tree (otherwise they are a list). The parts are built in
 * page order: the lines are drawn in the order they were collected.
 */
export function buildTree<P extends Person, U extends UnionRecord>(
  input: BuildInput<P, U>,
): { content: ReactNode; links: Link[]; branching: boolean } {
  const builder = createBuilder(input);
  const { person, family, width } = builder;
  const focusKey = builder.key();
  const groups = unionGroups(family, person.id);
  const childGroups = groups.filter((group) => group.children.length > 0);
  const branching = childGroups.length > 0 && descendantsFitAsTree(family, childGroups, width);

  const above = ancestors(builder, focusKey);
  const beside = siblings(builder);
  const middle = focusCard(builder, focusKey, groups);
  const below = descendants(builder, childGroups, branching);
  return {
    content: (
      <>
        {above}
        {beside}
        {middle}
        {below}
      </>
    ),
    links: builder.links,
    branching,
  };
}
