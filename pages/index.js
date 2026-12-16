import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChefHat, Truck, Radio, Leaf, Gift, Sparkles, Clock } from "lucide-react";
import { Button, Img, SectionTitle } from "@/components/ui";
import { ProductGrid } from "@/components/shop/ProductCard";
import useFetch from "@/lib/useFetch";
import { useMeta } from "@/context/MetaContext";
import { money } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { freeDeliveryLine } from "@/lib/delivery";

const u = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.8, ease: [0.2, 0.7, 0.2, 1] },
};

function Hero() {
  const { pricing } = useMeta();
  return (
    <section className="relative isolate min-h-[640px] overflow-hidden bg-[#14110e] text-white md:min-h-[min(92vh,860px)]">
      <motion.div className="absolute inset-0 -z-10" initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: "easeOut" }}>
        <Img src={u("1414235077428-338989a2e8c0", 2200)} alt="" eager className="h-full w-full !bg-[#14110e]" />
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/50 to-black/10" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-black/60 to-transparent" />

      <div className="container-x flex min-h-[640px] flex-col justify-center pb-28 pt-36 md:min-h-[min(92vh,860px)]">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.8 }} className="eyebrow mb-6 !text-[#d8bb85]">
          Kitchen · Pantry · Delivery
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
          className="max-w-3xl text-[54px] font-normal leading-[0.95] sm:text-[84px] lg:text-[104px]"
        >
          Seasonal cooking, <em className="font-display italic text-[#e6cf9f]">delivered</em> with care.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.9 }} className="mt-7 max-w-md text-[16px] leading-relaxed text-white/75">
          Dishes cooked to order in our kitchen and a pantry of ingredients we trust, brought to your table, hot and on time.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85, duration: 0.9 }} className="mt-10 flex flex-wrap gap-3">
          <Button href="/food" variant="brass" size="lg">
            Order from the menu <ArrowRight className="h-4 w-4" />
          </Button>
          <Button href="/store" size="lg" className="!bg-white/10 !text-white ring-1 ring-white/30 backdrop-blur hover:!bg-white/20">
            Shop the pantry
          </Button>
        </motion.div>
      </div>

      <div className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-black/25 backdrop-blur-md">
        <div className="container-x grid grid-cols-3 divide-x divide-white/15 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-white/80 sm:text-xs">
          <p className="py-4">Cooked to order</p>
          <p className="py-4">Free delivery within {pricing.delivery.freeWithinKm} km</p>
          <p className="py-4">Points on every order</p>
        </div>
      </div>
    </section>
  );
}

function Doors() {
  const doors = [
    { href: "/food", eyebrow: "The Kitchen", title: "Dine in, at home", text: "Thalis, wood-fired pizza, grills and desserts made fresh for every order.", img: u("1585937421612-70a008356fbe", 1400) },
    { href: "/store", eyebrow: "The Pantry", title: "Stock the shelves", text: "Aged rice, cold-pressed oils, fresh bread and everyday essentials.", img: u("1604719312566-8912e9227c6a", 1400) },
  ];
  return (
    <section className="container-x py-24">
      <div className="grid gap-6 md:grid-cols-2">
        {doors.map((d, i) => (
          <motion.div key={d.href} {...fade} transition={{ ...fade.transition, delay: i * 0.12 }}>
            <Link href={d.href} className="group relative block overflow-hidden rounded-[28px]">
              <Img src={d.img} alt="" className="aspect-[4/3] w-full sm:aspect-[5/4]" imgClassName="transition duration-[1200ms] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 text-white sm:p-10">
                <p className="eyebrow mb-3 !text-[#e2c58f]">{d.eyebrow}</p>
                <h3 className="text-4xl sm:text-5xl">{d.title}</h3>
                <p className="mt-3 max-w-sm text-sm text-white/75">{d.text}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em]">
                  Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Featured({ category, eyebrow, title, text, href, cta }) {
  const { data, loading } = useFetch(`/api/menu?category=${category}&featured=1&available=1`, { initial: [] });
  if (!loading && (!data || data.length === 0)) return null;
  return (
    <section className="container-x py-16">
      <motion.div {...fade}>
        <SectionTitle
          eyebrow={eyebrow}
          title={title}
          action={
            <Link href={href} className="group inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em]">
              {cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          }
        >
          {text}
        </SectionTitle>
      </motion.div>
      <ProductGrid items={(data || []).slice(0, 4)} loading={loading} count={4} />
    </section>
  );
}

function Story() {
  return (
    <section id="story" className="scroll-mt-24 bg-[#16130f] py-24 text-[#efe7da] md:py-32">
      <div className="container-x grid items-center gap-14 md:grid-cols-2">
        <motion.div {...fade} className="relative">
          <Img src={u("1517248135467-4c7edcad34c4", 1400)} alt="Our dining room" className="aspect-[4/5] rounded-[28px] !bg-[#221d18]" />
          <div className="absolute -bottom-8 -right-4 hidden w-56 rounded-2xl bg-[#efe7da] p-5 text-[#1f1b16] shadow-lift sm:block">
            <p className="font-display text-5xl leading-none">100%</p>
            <p className="mt-2 text-xs leading-relaxed text-[#6b6155]">of our dishes are cooked to order, never batch-held.</p>
          </div>
        </motion.div>
        <motion.div {...fade} transition={{ ...fade.transition, delay: 0.15 }}>
          <p className="eyebrow mb-5 !text-[#d8bb85]">Our story</p>
          <h2 className="text-5xl leading-[1.02] sm:text-6xl">
            A kitchen first.
            <br />
            <em className="italic text-[#e6cf9f]">Everything else follows.</em>
          </h2>
          <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-[#c3b8a6]">
            <p>
              We started as a small kitchen cooking the food we grew up with: slow gravies, honest breads and desserts worth saving room for. The pantry grew out of
              guests asking where we buy our rice, our oil, our coffee.
            </p>
            <p>Today you can order both together. Dinner from the kitchen and tomorrow&apos;s groceries, packed in the same bag and tracked live to your door.</p>
          </div>
          <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-8">
            {[
              [ChefHat, "Made to order"],
              [Leaf, "Market produce"],
              [Truck, "Careful delivery"],
            ].map(([Icon, label]) => (
              <div key={label}>
                <Icon className="h-6 w-6 text-[#d8bb85]" strokeWidth={1.4} />
                <p className="mt-3 text-[13px] font-semibold">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Steps() {
  const steps = [
    [ChefHat, "Choose", "Pick dishes from the menu and essentials from the pantry, all in one bag."],
    [Truck, "Pay your way", "Pay online with UPI, card or net banking, or choose cash on delivery."],
    [Radio, "Track it live", "Watch your order move from our kitchen to your door, step by step."],
  ];
  return (
    <section className="container-x py-24">
      <motion.div {...fade}>
        <SectionTitle eyebrow="How it works" title="Three steps to your table" align="center" />
      </motion.div>
      <div className="grid gap-px overflow-hidden rounded-[28px] border border-line bg-line md:grid-cols-3">
        {steps.map(([Icon, title, text], i) => (
          <motion.div key={title} {...fade} transition={{ ...fade.transition, delay: i * 0.1 }} className="bg-surface p-10">
            <div className="flex items-center justify-between">
              <Icon className="h-7 w-7 text-brass" strokeWidth={1.4} />
              <span className="font-display text-5xl text-line">0{i + 1}</span>
            </div>
            <h3 className="mt-8 text-3xl">{title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">{text}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function RewardsBand() {
  const { loyalty, pricing } = useMeta();
  const { user } = useAuth();
  const facts = [
    [Sparkles, `${loyalty.earnPercent.food}% back on food, ${loyalty.earnPercent.store}% on the pantry`, `On orders of ${money(loyalty.earnAbove)} or more, credited the moment your order is delivered.`],
    [Gift, `${money(loyalty.welcomeBonus)} to start`, `New accounts get ${loyalty.welcomeBonus} points, valid for ${loyalty.welcomeValidDays} days. 1 point is ₹1.`],
    [Clock, "Spend them at checkout", `Points last ${loyalty.earnValidDays} days and can pay for up to ${loyalty.maxRedeemPercent}% of your items. ${freeDeliveryLine(pricing.delivery)}.`],
  ];
  return (
    <section className="container-x pb-24">
      <motion.div {...fade} className="grid gap-10 rounded-[32px] border border-line bg-surface p-8 sm:p-12 lg:grid-cols-[0.9fr_1.4fr] lg:items-center">
        <div>
          <p className="eyebrow mb-4">Restu Rewards</p>
          <h2 className="text-5xl leading-[1.02]">Every meal brings the next one closer.</h2>
          <div className="mt-8">
            {user?.role === "user" ? (
              <Button href="/rewards" variant="outline">See your points <ArrowRight className="h-4 w-4" /></Button>
            ) : !user ? (
              <Button href="/register">Join and get {money(loyalty.welcomeBonus)} <ArrowRight className="h-4 w-4" /></Button>
            ) : null}
          </div>
        </div>
        <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-3">
          {facts.map(([Icon, title, text]) => (
            <div key={title} className="bg-bg p-6">
              <Icon className="h-6 w-6 text-brass" strokeWidth={1.4} />
              <p className="mt-5 font-display text-2xl leading-tight">{title}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

function Closing() {
  return (
    <section className="container-x">
      <motion.div {...fade} className="relative overflow-hidden rounded-[32px] bg-forest px-8 py-16 text-center text-white sm:py-24">
        <Img src={u("1555939594-58d7cb561ad1", 1800)} alt="" className="absolute inset-0 opacity-25 mix-blend-luminosity" />
        <div className="relative">
          <p className="eyebrow mb-5 !text-[#e2c58f]">Tonight&apos;s dinner, sorted</p>
          <h2 className="mx-auto max-w-2xl text-5xl leading-[1.02] sm:text-6xl">The table is set. All that&apos;s missing is you.</h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button href="/food" size="lg" className="!bg-white !text-[#1f1b16] hover:!bg-white/90">
              See the menu
            </Button>
            <Button href="/register" size="lg" className="!bg-transparent !text-white ring-1 ring-white/40 hover:!bg-white/10">
              Create an account
            </Button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Doors />
      <Featured category="food" eyebrow="Signatures" title="From our kitchen" text="The dishes our regulars come back for, cooked fresh the moment you order." href="/food" cta="Full menu" />
      <div className="py-8" />
      <Story />
      <Featured category="store" eyebrow="The pantry" title="Staff picks" text="Ingredients we use in our own kitchen, now on your shelf." href="/store" cta="Shop pantry" />
      <Steps />
      <RewardsBand />
      <Closing />
    </>
  );
}
