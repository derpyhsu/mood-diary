export type Mood = 1 | 2 | 3 | 4 | 5
export const MOODS: { id: Mood; name: string; hint: string }[] = [
  { id: 1, name: '低落', hint: '幾個字就好，寫不出來也沒關係' },
  { id: 2, name: '煩', hint: '全部倒出來，寫完可以不留' },
  { id: 3, name: '平常', hint: '平平的一天，記一句就好' },
  { id: 4, name: '滿足', hint: '哪一件事，讓今天沒有白過？' },
  { id: 5, name: '開心', hint: '趁現在快記下來，以後翻到會笑' },
]
export const nameOf = (m: Mood) => MOODS[m - 1].name
