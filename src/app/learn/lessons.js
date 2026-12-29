// ----- Learn: a lesson for every move -----
// How each move is danced, step by step, from both roles. `s` lists the steps: [the beat it starts on, what you do], or
// [beat, a, b] when the two of you do different things: a is the lark and b the robin, unless `by` says otherwise:
//   'active': a is those the move names (the robins, in a robins chain; the ones, in a cast off), b everyone else. `who` says who
//   that is when the move itself doesn't have a choice.
// {S}/{O}: the side chosen (right) and the other one; {T}/{U}: clockwise and counter-clockwise, to go with it; {them}: who
// it's danced with. Beats are counted at the move's usual length and stretch with it. `tip` is what a teacher would add;
// `end` is where you finish. In our own words, always.
const LESSONS = Contra.byName(f => f.lesson && (({ steps, ...more }) => ({ s: steps, ...more }))(f.lesson));   // (`steps` in a figure's file)

