// Example dances in the Dances panel: 111, 3, 33-33, Butter, Gaye's Groove, Dance Well and Prosper (two times through the
// tune), and dances that go two, four and five places at a time (Contra Quad, Four Places On, 40 Years of Penguin Pam), then one test dance for each other kind of formation (the same text as
// the files in dances/, which the tests check).
const EXAMPLES = [SAMPLE, SAMPLE_33, SAMPLE_BUTTER, SAMPLE_GAYE,
`Dance Well and Prosper
by Seth Tepfer, Will Mentor, and Cis Hinkle

Permission:	full
FormationBase:	Duple Minor - Becket
Progression:	Single
Direction:	CW
PhraseStructure:	8*8*2
Source:	The Caller's Box, dance 14573
A1
(4) Balance ring
(4) Men give-and-take neighbor
(8) Neighbor swing

A2
(8) Ladies chain to partner
(8) Slice left while ones roll away (W roll L, M side-step R)

B1
(16) Men turn contra corners

B2
(8) Men swing
(8) Partner swing

2A1
(4) Balance ring [with N2]
(4) Men give-and-take neighbor N2
(8) N2 neighbor swing

2A2
(8) Ladies chain to neighbor N2
(8) Slice left while ones roll away (W roll L, M side-step R)

2B1
(16) Women turn contra corners

2B2
(8) Women swing
(8) Partner swing`,
`40 Years of Penguin Pam
by Seth Tepfer

Permission: shared everywhere on ContraDB (https://contradb.com/dances/74)

FormationBase:	Becket - CW
Progression:	Quintuple
Figures:

A1
(8) circle left 3 places
(8) neighbors swing

A2
(8) circle left 3 places
(8) partners two hand turn 1½

B1
(8) left diagonal right left through ⁋
(8) right left through

B2
(8) left diagonal robins chain
(8) robins chain across set (this is shadow)

C1
(8) robins start a left diagonal half hey - rights in center, lefts on ends by right shoulder
(8) robins start a half hey - rights in center, lefts on ends

C2
(16) partners balance & swing`,
`Contra Quad
by Seth Tepfer

Permission: shared everywhere on ContraDB (https://contradb.com/dances/2219)

FormationBase:	Becket - CW
Progression:	Double
Figures:

A1
(8) balance & petronella
(8) neighbors swing

A2
(8) balance & petronella
(8) partners swing

B1
(8) robins start a left diagonal half hey - rights in center, lefts on ends ⁋
(8) robins start a half hey - rights in center, lefts on ends

B2
(16) partners balance & swing`,
`Four Places On (test dance)
by the simulator

Permission: test dance written for the simulator

FormationBase:	Becket - CW
Progression:	Quadruple
Figures:
A1
(8) On left diagonal, right and left through
(8) Right and left through
A2
(8) On left diagonal, right and left through
(8) Right and left through
B1
(8) Circle left 3/4
(8) Neighbor swing
B2
(8) Circle left 3/4
(8) Partner swing`,
`Simple Square (test dance)
by the simulator

Permission: test dance written for the simulator

FormationBase:	Square
Progression:	Single
Figures:
A1
(8) Heads forward and back
(8) Sides forward and back

A2
(8) Heads ladies chain
(8) Heads ladies chain

B1
(8) Sides right and left through
(8) Sides right and left through

B2
(8) Grand right and left
(8) Promenade home`,
`Rip and Snort Square
by the simulator

Permission: made up for the simulator, to show traditional square figures

FormationBase:	Square
Progression:	Single
Figures:
A1
(16) Rip and snort

A2
(4) Heads lead to the right
(8) Heads dive for the oyster
(4) Heads on to the next

B1
(8) Heads around that couple
(4) Heads go home
(4) Partners balance

B2
(8) Grand right and left
(8) Promenade home`,
`Grid Square (test dance)
by the simulator

Permission: test dance written for the simulator

FormationBase:	Grid Square
Progression:	Single
Figures:
A1
(8) Circle left
(8) Corner allemande left

A2
(8) Partner swing
(8) Heads star right

B1
(8) Heads pass through to the next square
(8) Sides pass through to the next square

B2
(16) Partner swing`,
`Circle Mixer (test dance)
by the simulator

Permission: test dance written for the simulator

FormationBase:	Circle Mixer
Progression:	Single
Figures:
A1
(8) Everyone forward and back
(8) Circle left 1/4

A2
(8) Partner do-si-do
(8) Corner allemande left 1

B1
(16) Corner swing

B2
(16) Promenade 1/4`,
`Triplet (test dance)
by the simulator

Permission: test dance written for the simulator

FormationBase:	Triplet - Proper
Progression:	Single
Figures:
A1
(8) In long lines, go forward and back
(4) 1s cast off
(4) 1s cast off with the 3s

A2
(8) 2s and 3s circle left
(8) 2s and 3s circle right

B1
(8) 2s and 3s first corners do-si-do
(8) 3s and 1s right and left through

B2
(8) 3s and 1s right and left through
(8) Turn single right`,
`Tempest (test dance)
by the simulator

Permission: test dance written for the simulator

FormationBase:	Tempest
Progression:	Single
Figures:
A1
(8) Circle left
(8) Circle right

A2
(8) Robins chain
(8) Robins chain

B1
(8) Neighbor do-si-do
(8) Neighbor swing

B2
(8) Partner balance
(8) Partner swing`];
