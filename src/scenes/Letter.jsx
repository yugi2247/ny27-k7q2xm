import { memo, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import Doodle, { SketchDefs } from '../components/Doodle'

// The letter. Each paragraph has two pencil sketches in the margins (left, right).
const PARAS = [
  { text: "My Dearest Chetu ❤️🥹", left: 'heart', right: 'sparkle', strong: true },
  { text: "As we step into another beautiful year, I just want to tell you how much you mean to me and how grateful I am to have you in my life.", left: 'firework', right: 'star' },
  { text: "Honestly, I don't know how to explain what changed in my life after you entered it. Everything feels a little different and a lot more beautiful now. I have someone to look forward to every day, someone whose messages can instantly bring a smile to my face, someone I miss even when we've just finished talking, and someone who has slowly become my favourite part of every day.", left: 'chat', right: 'phone' },
  { text: "You know what? One of my favourite feelings is waking up every morning knowing that you are there in my life. Even before I properly start my day, my first thought is you. Sometimes I just wish I could wake up to your good morning call every single day. Hearing your voice first thing in the morning would make my day so much happier. It might sound like a small thing, but these little moments mean a lot to me. I look forward to talking to you, sharing our silly conversations, telling you about my day and listening to yours. Even the smallest things feel special when they involve you.", left: 'sunrise', right: 'cup' },
  { text: "And Chetu, there is something else I really want to tell you. I am genuinely concerned about your health. I may remind you about eating on time, having proper food, drinking enough water and taking care of yourself quite often, but please understand that it all comes from how much I care about you. I don't want you to ignore yourself while managing everything else in life.", left: 'apple', right: 'drop' },
  { text: "I really want us to make a few healthy changes together. Let's eat properly, include nutritious food in our daily routine, get enough rest, exercise regularly and make time for ourselves. I want us to build a healthier lifestyle, not just for a few days but as a part of our everyday life.", left: 'dumbbell', right: 'bowl' },
  { text: "Let's make 2027 our year of positive changes. I want to see you feeling healthier, happier, more energetic and balanced. I want us to work towards better overall well-being and make sure we're giving our bodies the care and attention they deserve. Please don't think you have to do everything alone. I'll be there to support you, encourage you and do whatever I can to make this journey easier. Whether it's planning healthy meals, reminding you to eat, exercising together or simply checking if you've taken care of yourself, I genuinely want to be involved. Your health matters so much to me, Chetu. More than anything, I want to see you happy and healthy.", left: 'calendar', right: 'sprout' },
  { text: "Sometimes I think about our future, and honestly, it makes me smile. I imagine the day when we won't have to wait for calls or messages to talk to each other. We'll wake up in the same home, have breakfast together, take care of each other, plan our days, argue over silly things, laugh together and create our own little world.", left: 'house', right: 'egg' },
  { text: "I dream about us getting married, starting our own family and building the life we've spoken about. I want to be there for your dreams, your happiness, your difficult days and all the little things in between. I want us to support each other, grow together and make decisions together. Whatever we are dreaming about today, I hope we get to turn those dreams into our reality, one step at a time.", left: 'rings', right: 'family' },
  { text: "I know life won't always be perfect. There might be difficult days, misunderstandings and challenges, but I want us to face them together. I want us to understand each other, communicate openly, respect each other and never stop making efforts for one another.", left: 'umbrella', right: 'cloud' },
  { text: "Chetu, I don't just want to be someone who says I love you. I want to be someone who shows it through little things every day. I want to make sure you feel loved, cared for, respected and safe. I want to celebrate your happiness, support your ambitions and stand beside you whenever you need me.", left: 'gift', right: 'rose' },
  { text: "Thank you for entering my life and making my ordinary days so special. Thank you for being the person who makes me smile even when you're not around.", left: 'smile', right: 'heart' },
  { text: "I don't know how to put everything I feel into words, but I hope you understand that you are incredibly special to me.", left: 'pen', right: 'heart' },
  { text: "Happy New Year, my Chetu! ❤️", left: 'hat', right: 'firework', strong: true },
  { text: "Let's make 2027 a beautiful year for us — a year of better health, happiness, new beginnings, countless memories and little steps towards the future we dream of.", left: 'feet', right: 'star' },
  { text: "I love you so much, Chetu. More than I probably tell you, and in more ways than I can ever explain.", left: 'infinity', right: 'heart' },
  { text: "Here's to us, our dreams and the beautiful life waiting for us. ❤️🫂", left: 'glasses', right: 'house', strong: true },
]
const LINES = PARAS.map((p) => p.text)

const CHARS = LINES.map((l) => Array.from(l))
const starts = CHARS.map((_, i) => CHARS.slice(0, i).reduce((n, l) => n + l.length, 0))
const TOTAL = CHARS.reduce((n, l) => n + l.length, 0)

// Only the row being written is redrawn on each beat, so the long letter stays smooth on a phone.
const Row = memo(function Row({ i, line, shown, writing, pen }) {
  const para = PARAS[i]
  return (
    <div className={`row${shown > 0 || writing ? ' on' : ''}`}>
      <Doodle name={para.left} tilt={i % 2 ? -6 : 5} />
      <p className={para.strong ? 'strong' : undefined} aria-label={LINES[i]}>
        <span aria-hidden="true">{line.slice(0, shown).join('')}</span>
        {writing && <span ref={pen} />}
        <span aria-hidden="true" className="unwritten">{line.slice(shown).join('')}</span>
      </p>
      <Doodle name={para.right} tilt={i % 2 ? 6 : -5} delay={0.25} />
    </div>
  )
})

export default function Letter() {
  const [n, setN] = useState(0)
  const paper = useRef(null)
  const pen = useRef(null)
  const follow = useRef(true) // the page follows the pen until she scrolls by hand

  useEffect(() => {
    if (n >= TOTAL) return
    let end = 0
    const paragraphEnd = CHARS.some((l) => (end += l.length) === n)
    // three letters per beat, never running over the end of a paragraph
    let next = n, e2 = 0
    for (const l of CHARS) { e2 += l.length; if (e2 > n) { next = Math.min(n + 3, e2); break } }
    const t = setTimeout(() => setN(next), paragraphEnd ? 380 : 28)
    return () => clearTimeout(t)
  }, [n])

  useEffect(() => {
    // keep the line being written in view, but only while she hasn't taken over the scrolling
    const el = paper.current
    if (n >= TOTAL || !pen.current || !follow.current) return
    const bottom = pen.current.offsetTop - el.clientHeight + 90
    if (bottom > el.scrollTop) el.scrollTop = bottom
  }, [n])

  const takeOver = () => { follow.current = false }
  const onScroll = () => {
    const el = paper.current
    // scrolling down until the pen is well inside the page hands the scrolling back to the letter
    if (pen.current && pen.current.offsetTop > el.scrollTop && pen.current.offsetTop < el.scrollTop + el.clientHeight - 120) follow.current = true
  }

  return (
    <div className="letter-wrap">
      <motion.div
        ref={paper}
        className="paper"
        tabIndex={0}
        onClick={() => setN(TOTAL)}
        onWheel={takeOver}
        onTouchMove={takeOver}
        onScroll={onScroll}
        initial={{ opacity: 0, rotateX: -55, y: 60 }}
        animate={{ opacity: 1, rotateX: 0, y: 0 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      >
        <SketchDefs />
        {CHARS.map((line, i) => {
          const from = starts[i]
          const shown = Math.max(0, Math.min(line.length, n - from))
          const writing = n < TOTAL && n >= from && n < from + line.length
          return <Row key={i} i={i} line={line} shown={shown} writing={writing} pen={pen} />
        })}
      </motion.div>
      <p className="hint">{n < TOTAL ? 'Tap the letter to read it all at once' : ''}</p>
    </div>
  )
}
