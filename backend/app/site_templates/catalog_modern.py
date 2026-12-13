"""More distinctive starters: dark/neon tech, editorial, minimal, bold and luxe looks.

Same rules as the first catalog: generic wording, empty contact details, no invented
prices or reviews. Colours are chosen so white button text stays readable.
"""

from .base import L, SiteTemplate, page, sec
from .catalog import CONTACT_NOTE, NO_REVIEWS, SAMPLE_NOTE, _foot, _nav

PRICES_NOTE = "Pricing shows 'Contact us' until you enter your own prices."
CONTACT = dict(email="", phone="", address="", whatsapp="")
PLAN = lambda name, hi=False, href="#contact": {  # noqa: E731
    "name": name, "price": "Contact us", "period": "", "features": ["Describe what is included"],
    "cta_label": "Get in touch", "cta_href": href, "highlighted": hi,
}

NEON_NEXUS = SiteTemplate(
    id="neon-nexus", name="Neon Nexus", category="Tech & Startup",
    description="A dark, futuristic landing page with a monospace look for a software product or tech startup.",
    business_type="business", tags=["saas", "software", "startup", "dark", "futuristic", "neon"],
    theme={"primary": "#0891b2", "background": "#070b14", "text": "#e6f1ff", "font": "mono"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, PRICES_NOTE, "Describe your real product. Do not claim numbers or customers you cannot back up."],
    pages=[page("Home", "home",
        _nav("your_product", [("Features", "#features"), ("How it works", "#services"), ("Pricing", "#pricing"), ("FAQ", "#faq")], ("Get started", "#contact"), "a"),
        sec("hero", "a", pad="lg", heading="Build the future, faster", subheading="One sentence about what your product does and who it is for. Keep it concrete.",
            cta_primary=L("Get started", "#contact"), cta_secondary=L("See how it works", "#services")),
        sec("features", "a", bg="#0b1220", heading="Built for speed", subheading="Replace these with your real features.",
            items=[{"title": "Fast by design", "text": "Explain a real speed benefit.", "icon": "zap"},
                   {"title": "Secure", "text": "Only claim security you provide.", "icon": "shield"},
                   {"title": "Simple", "text": "Easy for anyone to start.", "icon": "sparkles"},
                   {"title": "Always improving", "text": "Describe your update process.", "icon": "star"},
                   {"title": "Made for teams", "text": "Describe collaboration.", "icon": "users"},
                   {"title": "Reliable", "text": "Describe your support.", "icon": "clock"}]),
        sec("services", "b", heading="How it works", subheading="Three steps from idea to result.",
            items=[{"title": "01  Connect", "text": "Describe the first step.", "price": ""},
                   {"title": "02  Configure", "text": "Describe the second step.", "price": ""},
                   {"title": "03  Launch", "text": "Describe the third step.", "price": ""}]),
        sec("pricing", "a", bg="#0b1220", heading="Plans", subheading="Add your own prices when you are ready.",
            plans=[PLAN("Starter"), PLAN("Pro", True), PLAN("Team")]),
        sec("faq", "b", heading="FAQ", items=[{"question": "Is there a free trial?", "answer": "Say whether you offer one."}, {"question": "Can I cancel any time?", "answer": "Add your policy."}, {"question": "Where is my data stored?", "answer": "Explain accurately."}]),
        sec("cta", "c", align="center", heading="Ready to launch?", text="Tell us what you are building.", button=L("Contact us", "#contact")),
        sec("contact", "b", heading="Talk to us", text="Questions or a demo request.", **CONTACT),
        _foot("your_product", "© Your Product. All rights reserved.", [("Features", "#features"), ("Contact", "#contact")], "a"))],
)

CYBER_STUDIO = SiteTemplate(
    id="cyber-studio", name="Cyber Studio", category="Tech & Startup",
    description="Black, magenta and monospace: an edgy site for a game studio, dev shop or digital lab.",
    business_type="agency", tags=["games", "studio", "developer", "dark", "futuristic"],
    theme={"primary": "#c026d3", "background": "#09090b", "text": "#fafafa", "font": "mono"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "Replace the picture placeholders with your own work.", NO_REVIEWS],
    pages=[page("Home", "home",
        _nav("CYBER//STUDIO", [("Work", "#image-gallery"), ("Services", "#services"), ("About", "#about"), ("Contact", "#contact")], ("Start a project", "#contact"), "b"),
        sec("hero", "c", pad="lg", align="center", heading="We make digital things that feel alive", subheading="Games, interfaces and experiments. Replace this with your own one-line pitch.",
            cta_primary=L("See our work", "#image-gallery"), cta_secondary=L("Say hello", "#contact")),
        sec("image_gallery", "b", heading="Recent work", images=[{"alt": f"Project {i}: add a title and picture"} for i in range(1, 9)]),
        sec("services", "a", bg="#111114", heading="What we build", subheading="",
            items=[{"title": "Interactive", "text": "Games and prototypes.", "price": ""}, {"title": "Web", "text": "Sites and web apps.", "price": ""}, {"title": "Visuals", "text": "Motion and 3D.", "price": ""}]),
        sec("about", "c", heading="Who we are", body="Introduce the team, the tools you love and how you like to work with clients."),
        sec("cta", "b", align="center", heading="Got a wild idea?", text="Tell us. We like wild ideas.", button=L("Start a project", "#contact")),
        sec("contact", "a", heading="Contact", text="Tell us about your project.", **CONTACT),
        _foot("CYBER//STUDIO", "© Your Studio. All rights reserved.", [("Work", "#image-gallery"), ("Contact", "#contact")], "b"))],
)

AI_LABS = SiteTemplate(
    id="ai-labs", name="AI Labs", category="Tech & Startup",
    description="Deep indigo and violet, centred and calm: for an AI product, research group or data company.",
    business_type="business", tags=["ai", "startup", "data", "dark", "modern"],
    theme={"primary": "#7c3aed", "background": "#0b1020", "text": "#e2e8f0", "font": "sans"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, PRICES_NOTE, "Be specific and honest about what your AI can and cannot do."],
    pages=[page("Home", "home",
        _nav("Your AI Lab", [("Product", "#features"), ("About", "#about"), ("Pricing", "#pricing"), ("FAQ", "#faq")], ("Request access", "#contact"), "b"),
        sec("hero", "b", pad="lg", align="center", heading="Intelligence that works for you", subheading="Explain in plain words what your AI does and the problem it solves.",
            cta_primary=L("Request access", "#contact"), cta_secondary=L("Learn more", "#features")),
        sec("features", "c", bg="#101733", heading="What it does", subheading="",
            items=[{"title": "Understands context", "text": "Describe a real capability.", "icon": "sparkles"}, {"title": "Fits your tools", "text": "Describe integrations.", "icon": "zap"},
                   {"title": "Private by design", "text": "Describe your data handling.", "icon": "shield"}, {"title": "Human in control", "text": "Describe oversight.", "icon": "users"}]),
        sec("about", "c", heading="Our approach", body="Share your mission, your team's background and how you test your systems."),
        sec("pricing", "c", bg="#101733", heading="Access", subheading="Tell visitors how to get started.", plans=[PLAN("Individual"), PLAN("Organisation", True)]),
        sec("faq", "a", heading="Questions", items=[{"question": "How accurate is it?", "answer": "Be honest and specific."}, {"question": "Who can see my data?", "answer": "Explain your policy."}]),
        sec("cta", "b", align="center", heading="See it for yourself", text="Request a walkthrough.", button=L("Request access", "#contact")),
        sec("contact", "b", heading="Get in touch", text="We reply to every message.", **CONTACT),
        _foot("Your AI Lab", "© Your AI Lab. All rights reserved.", [("Product", "#features"), ("Contact", "#contact")], "b"))],
)

ORBIT_APP = SiteTemplate(
    id="orbit-app", name="Orbit App", category="Tech & Startup",
    description="A bright, friendly landing page for a mobile or web app, with a place for screenshots.",
    business_type="business", tags=["app", "mobile", "product", "light", "modern"],
    theme={"primary": "#4f46e5", "background": "#ffffff", "text": "#0f172a", "font": "sans"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "Add real screenshots as image links, and only list features your app has.", PRICES_NOTE],
    pages=[page("Home", "home",
        _nav("YourApp", [("Features", "#features"), ("Screens", "#image-gallery"), ("Pricing", "#pricing"), ("FAQ", "#faq")], ("Download", "#cta"), "a"),
        sec("hero", "a", pad="lg", heading="Your day, simplified", subheading="One sentence about what your app helps people do.", cta_primary=L("Get the app", "#cta"), cta_secondary=L("See features", "#features")),
        sec("features", "b", heading="Everything you need", subheading="",
            items=[{"title": "Easy to start", "text": "Describe onboarding.", "icon": "zap"}, {"title": "Works offline", "text": "Only if true.", "icon": "shield"}, {"title": "Syncs everywhere", "text": "Only if true.", "icon": "sparkles"}, {"title": "Made with care", "text": "Describe your design approach.", "icon": "heart"}]),
        sec("image_gallery", "b", bg="#eef2ff", heading="Inside the app", images=[{"alt": f"Screenshot {i}: add an image"} for i in range(1, 5)]),
        sec("pricing", "a", heading="Pricing", subheading="Add your plans.", plans=[PLAN("Free plan"), PLAN("Plus", True)]),
        sec("faq", "a", heading="Questions", items=[{"question": "Which devices are supported?", "answer": "List them."}, {"question": "How do I get help?", "answer": "Add your support details."}]),
        sec("cta", "a", align="center", heading="Try it today", text="Replace with a link to your store page.", button=L("Get the app", "#contact")),
        sec("contact", "a", heading="Contact support", text="", **CONTACT),
        _foot("YourApp", "© Your App. All rights reserved.", [("Features", "#features"), ("Contact", "#contact")], "a"))],
)

MINIMAL_MONO = SiteTemplate(
    id="minimal-mono", name="Minimal Mono", category="Creative",
    description="Stark black and white, monospace type, lots of space. For people who like it quiet and sharp.",
    business_type="portfolio", tags=["minimal", "brutalist", "black and white", "designer"],
    theme={"primary": "#111111", "background": "#ffffff", "text": "#111111", "font": "mono"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "Replace the picture placeholders with your work."],
    pages=[page("Home", "home",
        _nav("your.name", [("work", "#image-gallery"), ("about", "#about"), ("contact", "#contact")], None, "a"),
        sec("hero", "b", pad="lg", heading="Designer. Maker. Problem solver.", subheading="A short, honest line about what you do.", cta_primary=L("View work", "#image-gallery")),
        sec("image_gallery", "b", heading="Work", images=[{"alt": f"Project {i}"} for i in range(1, 9)]),
        sec("about", "a", heading="About", body="Write a few plain sentences about yourself and the work you like doing."),
        sec("services", "b", heading="Services", subheading="", items=[{"title": "Identity", "text": "Logos and systems.", "price": ""}, {"title": "Web", "text": "Simple, fast sites.", "price": ""}, {"title": "Print", "text": "Posters and books.", "price": ""}]),
        sec("contact", "b", heading="Contact", text="Say hello.", **CONTACT),
        _foot("your.name", "© Your Name", [("work", "#image-gallery"), ("contact", "#contact")], "b"))],
)

EDITORIAL = SiteTemplate(
    id="editorial-serif", name="Editorial", category="Creative",
    description="A refined, magazine-style site with serif type for a writer, blogger or publication.",
    business_type="blog", tags=["blog", "writer", "magazine", "serif", "elegant"],
    theme={"primary": "#9a3412", "background": "#faf7f2", "text": "#1c1917", "font": "serif"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "The post list is a layout only: you add each post's title and summary by hand."],
    pages=[page("Home", "home",
        _nav("The Journal", [("Latest", "#product-gallery"), ("Topics", "#services"), ("About", "#about"), ("Contact", "#contact")], None, "b"),
        sec("hero", "b", pad="lg", align="center", heading="Thoughtful writing on things that matter", subheading="A short line about what you write and who it is for.", cta_primary=L("Read the latest", "#product-gallery")),
        sec("product_gallery", "b", heading="Latest posts", subheading="Add your own titles and summaries.",
            items=[{"name": f"Post title {i}", "description": "A one or two line summary of the post.", "price": ""} for i in range(1, 5)]),
        sec("services", "b", heading="Topics", subheading="", items=[{"title": "Topic one", "text": "What you cover here.", "price": ""}, {"title": "Topic two", "text": "What you cover here.", "price": ""}, {"title": "Topic three", "text": "What you cover here.", "price": ""}]),
        sec("about", "c", heading="About the author", body="Introduce yourself and why you write."),
        sec("contact", "b", heading="Write to me", text="Pitches, questions and kind words are welcome.", **CONTACT),
        _foot("The Journal", "© The Journal. All rights reserved.", [("Latest", "#product-gallery"), ("Contact", "#contact")], "b"))],
)

PASTEL_POP = SiteTemplate(
    id="pastel-pop", name="Pastel Pop", category="Shop",
    description="Soft pinks and rounded type: playful and friendly, for a boutique, kids' brand or gift shop.",
    business_type="ecommerce", tags=["boutique", "gifts", "kids", "pastel", "playful"],
    theme={"primary": "#e11d48", "background": "#fff1f2", "text": "#4c0519", "font": "rounded"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "This is a catalogue, not a checkout: customers contact you to order.", "Add your real products, prices and pictures."],
    pages=[page("Home", "home",
        _nav("Your Boutique", [("Shop", "#product-gallery"), ("Why us", "#features"), ("Contact", "#contact")], ("Order", "#contact"), "a"),
        sec("hero", "a", heading="Little things that make people smile", subheading="Tell shoppers what you sell and what makes it special.", cta_primary=L("Shop now", "#product-gallery"), cta_secondary=L("How to order", "#contact")),
        sec("product_gallery", "a", heading="Favourites", subheading="Add your own products.", items=[{"name": f"Product {i}", "description": "A short description.", "price": ""} for i in range(1, 7)]),
        sec("features", "a", heading="Why you'll love us", subheading="", items=[{"title": "Handpicked", "text": "Chosen with care.", "icon": "heart"}, {"title": "Gift ready", "text": "Describe wrapping.", "icon": "sparkles"}, {"title": "Quick delivery", "text": "Add your delivery details.", "icon": "truck"}]),
        sec("testimonials", "c", heading="Happy customers", items=[{"quote": "Add a real customer quote here.", "author": "Customer name", "role": ""}]),
        sec("cta", "a", align="center", heading="Something special in mind?", text="Message us and we'll help you choose.", button=L("Message us", "#contact")),
        sec("contact", "a", heading="Say hello", text="", **CONTACT),
        _foot("Your Boutique", "© Your Boutique. All rights reserved.", [("Shop", "#product-gallery"), ("Contact", "#contact")], "a"))],
)

GYM_PULSE = SiteTemplate(
    id="gym-pulse", name="Gym Pulse", category="Health & Fitness",
    description="Black and bold orange with big type: high energy for a gym, trainer or sports club.",
    business_type="business", tags=["gym", "fitness", "trainer", "sports", "bold", "dark"],
    theme={"primary": "#c2410c", "background": "#0a0a0a", "text": "#fafafa", "font": "sans"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, PRICES_NOTE, "Add your real class times, trainers and any health or safety information."],
    pages=[page("Home", "home",
        _nav("YOUR GYM", [("Classes", "#services"), ("Why us", "#features"), ("Join", "#pricing"), ("Contact", "#contact")], ("Join now", "#pricing"), "c"),
        sec("hero", "c", pad="lg", heading="Train harder. Feel stronger.", subheading="A short, motivating line about your gym and who it is for.", cta_primary=L("Join now", "#pricing"), cta_secondary=L("See classes", "#services")),
        sec("features", "b", heading="Why train here", subheading="", items=[{"title": "Expert coaches", "text": "Describe real qualifications.", "icon": "award"}, {"title": "All levels", "text": "Beginners welcome.", "icon": "users"}, {"title": "Open early", "text": "Add your real hours.", "icon": "clock"}, {"title": "Great energy", "text": "Describe the atmosphere.", "icon": "zap"}]),
        sec("services", "a", bg="#141414", heading="Classes", subheading="Add your timetable.", items=[{"title": "Strength", "text": "Build power safely.", "price": ""}, {"title": "Cardio", "text": "Get your heart rate up.", "price": ""}, {"title": "Mobility", "text": "Move better every day.", "price": ""}]),
        sec("pricing", "a", heading="Membership", subheading="Add your own prices.", plans=[PLAN("Day pass", False, "#contact"), PLAN("Monthly", True), PLAN("Annual")]),
        sec("faq", "c", heading="Questions", items=[{"question": "Do I need experience?", "answer": "Say who classes are for."}, {"question": "Can I try a class?", "answer": "Add your trial policy."}]),
        sec("contact", "a", heading="Find us", text="Drop in or send a message.", **CONTACT),
        _foot("YOUR GYM", "© Your Gym. All rights reserved.", [("Classes", "#services"), ("Contact", "#contact")], "c"))],
)

LUXE_SALON = SiteTemplate(
    id="luxe-salon", name="Luxe Salon", category="Beauty & Wellness",
    description="Dark, warm and elegant with serif type: for a salon, spa, barber or beauty studio.",
    business_type="business", tags=["salon", "spa", "beauty", "luxury", "dark", "elegant"],
    theme={"primary": "#a16207", "background": "#1c1917", "text": "#f5f5f4", "font": "serif"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "Add your real treatments, prices and booking steps.", NO_REVIEWS],
    pages=[page("Home", "home",
        _nav("Your Salon", [("Treatments", "#services"), ("Gallery", "#image-gallery"), ("Visit", "#contact")], ("Book", "#contact"), "b"),
        sec("hero", "b", pad="lg", align="center", heading="Time for you", subheading="A calm, welcoming space to look and feel your best.", cta_primary=L("Book a visit", "#contact"), cta_secondary=L("Our treatments", "#services")),
        sec("services", "b", heading="Treatments", subheading="Add your own treatments and prices.", items=[{"title": "Treatment one", "text": "A short description.", "price": ""}, {"title": "Treatment two", "text": "A short description.", "price": ""}, {"title": "Treatment three", "text": "A short description.", "price": ""}, {"title": "Treatment four", "text": "A short description.", "price": ""}]),
        sec("image_gallery", "a", bg="#292524", heading="The space", images=[{"alt": f"Add a photo {i}"} for i in range(1, 7)]),
        sec("testimonials", "b", heading="Kind words", items=[{"quote": "Add a real client quote here.", "author": "Client name", "role": ""}]),
        sec("cta", "c", align="center", heading="Book your visit", text="Appointments are recommended.", button=L("Book now", "#contact")),
        sec("contact", "b", heading="Visit us", text="Add your opening hours.", **CONTACT),
        _foot("Your Salon", "© Your Salon. All rights reserved.", [("Treatments", "#services"), ("Contact", "#contact")], "b"))],
)

SKYLINE = SiteTemplate(
    id="skyline-homes", name="Skyline Homes", category="Property",
    description="Confident navy and clean layout for an estate agent, builder or property manager.",
    business_type="business", tags=["real estate", "property", "agent", "homes"],
    theme={"primary": "#1e3a8a", "background": "#f8fafc", "text": "#0f172a", "font": "sans"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "Add your real listings with accurate details and prices.", NO_REVIEWS],
    pages=[page("Home", "home",
        _nav("Your Realty", [("Listings", "#product-gallery"), ("Services", "#services"), ("About", "#about"), ("Contact", "#contact")], ("Enquire", "#contact"), "a"),
        sec("hero", "a", pad="lg", heading="Find the place that feels like home", subheading="Say where you work and who you help: buyers, sellers or renters.", cta_primary=L("View listings", "#product-gallery"), cta_secondary=L("Talk to an agent", "#contact")),
        sec("product_gallery", "a", heading="Featured properties", subheading="Add your own listings.", items=[{"name": f"Property {i}", "description": "Location, size and key details.", "price": ""} for i in range(1, 7)]),
        sec("services", "a", heading="How we help", subheading="", items=[{"title": "Buying", "text": "Guidance from search to keys.", "price": ""}, {"title": "Selling", "text": "Present and price your home.", "price": ""}, {"title": "Renting", "text": "Find or manage a rental.", "price": ""}]),
        sec("about", "a", heading="Local knowledge you can trust", body="Introduce your agency, your area and your experience."),
        sec("faq", "b", heading="Questions", items=[{"question": "How do I book a viewing?", "answer": "Explain the steps."}, {"question": "What areas do you cover?", "answer": "List your areas."}]),
        sec("contact", "a", heading="Make an enquiry", text="Tell us what you are looking for.", **CONTACT),
        _foot("Your Realty", "© Your Realty. All rights reserved.", [("Listings", "#product-gallery"), ("Contact", "#contact")], "a"))],
)

SUMMIT = SiteTemplate(
    id="summit-event", name="Summit", category="Events",
    description="A vivid dark landing page for a conference, meetup, workshop or launch event.",
    business_type="other", tags=["event", "conference", "meetup", "dark", "tickets"],
    theme={"primary": "#db2777", "background": "#14102e", "text": "#ede9fe", "font": "sans"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, PRICES_NOTE, "Add your real date, venue, speakers and schedule. Nothing here is a real event."],
    pages=[page("Home", "home",
        _nav("Your Event", [("About", "#features"), ("Schedule", "#services"), ("Tickets", "#pricing"), ("FAQ", "#faq")], ("Get tickets", "#pricing"), "a"),
        sec("hero", "c", pad="lg", align="center", heading="One day. Big ideas.", subheading="Add your event's date, place and what people will take away.", cta_primary=L("Get tickets", "#pricing"), cta_secondary=L("See the schedule", "#services")),
        sec("features", "a", bg="#1b1640", heading="What to expect", subheading="", items=[{"title": "Great speakers", "text": "Introduce your speakers.", "icon": "star"}, {"title": "Hands-on", "text": "Describe workshops.", "icon": "zap"}, {"title": "Meet people", "text": "Describe networking.", "icon": "users"}]),
        sec("services", "b", heading="Schedule", subheading="Add your real timetable.", items=[{"title": "Opening", "text": "Welcome and introduction.", "price": ""}, {"title": "Talk one", "text": "Speaker and topic.", "price": ""}, {"title": "Workshop", "text": "What attendees will do.", "price": ""}, {"title": "Closing", "text": "Wrap-up and thanks.", "price": ""}]),
        sec("pricing", "a", bg="#1b1640", heading="Tickets", subheading="Add your ticket types and prices.", plans=[PLAN("Standard", False, "#contact"), PLAN("Supporter", True), PLAN("Group")]),
        sec("faq", "a", heading="Good to know", items=[{"question": "Where is it?", "answer": "Add the venue and directions."}, {"question": "Is food provided?", "answer": "Add catering details."}]),
        sec("contact", "b", heading="Questions?", text="We're happy to help.", **CONTACT),
        _foot("Your Event", "© Your Event. All rights reserved.", [("Tickets", "#pricing"), ("Contact", "#contact")], "a"))],
)

HOPE = SiteTemplate(
    id="hope-community", name="Hope Community", category="Community",
    description="A warm, trustworthy site for a charity, school, mosque, club or community group.",
    business_type="other", tags=["nonprofit", "charity", "community", "volunteer"],
    theme={"primary": "#15803d", "background": "#f0fdf4", "text": "#052e16", "font": "sans"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "Add your real mission, programmes and, if you accept donations, how people can give.", NO_REVIEWS],
    pages=[page("Home", "home",
        _nav("Your Organisation", [("Our work", "#features"), ("About", "#about"), ("Get involved", "#cta"), ("Contact", "#contact")], ("Get involved", "#cta"), "a"),
        sec("hero", "a", pad="lg", heading="Together, we make a difference", subheading="Describe your mission in one clear sentence.", cta_primary=L("Get involved", "#cta"), cta_secondary=L("Our work", "#features")),
        sec("features", "a", heading="What we do", subheading="", items=[{"title": "Programme one", "text": "Describe who it helps.", "icon": "heart"}, {"title": "Programme two", "text": "Describe who it helps.", "icon": "users"}, {"title": "Programme three", "text": "Describe who it helps.", "icon": "leaf"}]),
        sec("about", "b", heading="Our story", body="Explain why you started, who is involved and what you hope to change."),
        sec("image_gallery", "a", heading="In our community", images=[{"alt": f"Add a photo {i}"} for i in range(1, 7)]),
        sec("cta", "a", align="center", heading="Join us", text="Volunteer, donate or spread the word. Replace with how people can help.", button=L("Contact us", "#contact")),
        sec("faq", "a", heading="Questions", items=[{"question": "How can I volunteer?", "answer": "Explain how."}, {"question": "Where does support go?", "answer": "Be transparent and accurate."}]),
        sec("contact", "a", heading="Get in touch", text="We'd love to hear from you.", **CONTACT),
        _foot("Your Organisation", "© Your Organisation. All rights reserved.", [("Our work", "#features"), ("Contact", "#contact")], "a"))],
)

LENS = SiteTemplate(
    id="lens-studio", name="Lens Studio", category="Creative",
    description="A moody, picture-first site for a photographer or videographer.",
    business_type="portfolio", tags=["photography", "video", "gallery", "dark", "visual"],
    theme={"primary": "#be123c", "background": "#0c0a09", "text": "#e7e5e4", "font": "sans"},
    notes=[SAMPLE_NOTE, CONTACT_NOTE, "Replace the picture placeholders with your own photos (image links for now).", NO_REVIEWS],
    pages=[page("Home", "home",
        _nav("YOUR LENS", [("Gallery", "#image-gallery"), ("Packages", "#services"), ("About", "#about"), ("Contact", "#contact")], ("Book a shoot", "#contact"), "a"),
        sec("hero", "b", pad="lg", align="center", heading="Moments, framed", subheading="Say what you shoot: weddings, portraits, events or products.", cta_primary=L("View gallery", "#image-gallery"), cta_secondary=L("Book a shoot", "#contact")),
        sec("image_gallery", "c", heading="Gallery", images=[{"alt": f"Photo {i}: add your image"} for i in range(1, 10)]),
        sec("services", "a", bg="#151210", heading="Packages", subheading="Describe what you offer.", items=[{"title": "Portrait session", "text": "Describe it.", "price": ""}, {"title": "Event coverage", "text": "Describe it.", "price": ""}, {"title": "Commercial", "text": "Describe it.", "price": ""}]),
        sec("about", "b", heading="Behind the lens", body="A few lines about your style, experience and what clients can expect."),
        sec("contact", "a", heading="Book a shoot", text="Tell me about your idea.", **CONTACT),
        _foot("YOUR LENS", "© Your Name. All rights reserved.", [("Gallery", "#image-gallery"), ("Contact", "#contact")], "b"))],
)

MODERN_TEMPLATES = [NEON_NEXUS, CYBER_STUDIO, AI_LABS, ORBIT_APP, MINIMAL_MONO, EDITORIAL, PASTEL_POP, GYM_PULSE, LUXE_SALON, SKYLINE, SUMMIT, HOPE, LENS]
