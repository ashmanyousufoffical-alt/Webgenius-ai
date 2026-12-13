"""The website specification.

Every generated (or template, or hand-edited) site is plain JSON that matches these models.
The AI never produces code: it produces data, which is validated here and later rendered
by a fixed set of components. Text is data too, so renderers must always escape it.
"""

import re
from typing import Annotated, Literal, Union

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    TypeAdapter,
    model_validator,
)

_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
# Allowed link targets: in-page anchors, same-site paths, internal page refs ("page:about"),
# http(s), mailto and tel. Anything else (javascript:, data:, //host, ...) is rejected.
_HREF = re.compile(
    r"^(#[\w-]{0,60}"
    r"|/(?!/)[\w\-./?=&%#]{0,200}"
    r"|page:[a-z0-9-]{1,60}"
    r"|https?://[^\s<>\"']{1,300}"
    r"|mailto:[^\s<>\"']{3,200}"
    r"|tel:[+\d\s\-().]{3,30})$"
)
_IMAGE = re.compile(r"^(https://[^\s<>\"']{1,500}|/assets/[\w\-./]{1,200})$")


def _check_color(v: str) -> str:
    if not _HEX.match(v):
        raise ValueError("Color must look like #1a2b3c")
    return v.lower()


def _check_href(v: str) -> str:
    if not _HREF.match(v):
        raise ValueError("Unsafe or invalid link")
    return v


def _check_image(v: str) -> str:
    if ".." in v or not _IMAGE.match(v):
        raise ValueError("Image must be an https URL or an /assets/ path")
    return v


Color = Annotated[str, AfterValidator(_check_color)]
Href = Annotated[str, AfterValidator(_check_href)]
ImageUrl = Annotated[str, AfterValidator(_check_image)]
Label = Annotated[str, Field(min_length=1, max_length=60)]
Short = Annotated[str, Field(max_length=120)]
Title = Annotated[str, Field(min_length=1, max_length=120)]
Medium = Annotated[str, Field(max_length=400)]
Long = Annotated[str, Field(max_length=2000)]
Tiny = Annotated[str, Field(max_length=30)]

Icon = Literal[
    "sparkles", "heart", "shield", "zap", "star", "clock", "leaf", "truck", "users", "award"
]


ICON_CYCLE: tuple[str, ...] = ("sparkles", "heart", "shield", "zap", "star", "clock", "leaf", "award")


class _Base(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


class Link(_Base):
    label: Label
    href: Href = "#"


# --- Items -------------------------------------------------------------------------------


class FeatureItem(_Base):
    title: Title
    text: Medium = ""
    icon: Icon = "sparkles"


class ServiceItem(_Base):
    title: Title
    text: Medium = ""
    price: Tiny = ""


class ProductItem(_Base):
    name: Title
    description: Medium = ""
    price: Tiny = ""
    image_url: ImageUrl | None = None


class GalleryImage(_Base):
    alt: Short = ""
    url: ImageUrl | None = None


class Testimonial(_Base):
    quote: Medium
    author: Short
    role: Short = ""


class Plan(_Base):
    name: Title
    price: Tiny = ""
    period: Tiny = ""
    features: list[Short] = Field(default_factory=list, max_length=8)
    cta_label: Label = "Choose plan"
    cta_href: Href = "#"
    highlighted: bool = False


class FaqItem(_Base):
    question: Title
    answer: Medium = ""


# --- Section contents ---------------------------------------------------------------------


class NavbarContent(_Base):
    brand: Title
    links: list[Link] = Field(default_factory=list, max_length=8)
    cta: Link | None = None


class HeroContent(_Base):
    heading: Title
    subheading: Medium = ""
    cta_primary: Link | None = None
    cta_secondary: Link | None = None
    image_url: ImageUrl | None = None


class AboutContent(_Base):
    heading: Title
    body: Long = ""
    image_url: ImageUrl | None = None


class FeaturesContent(_Base):
    heading: Title
    subheading: Medium = ""
    items: list[FeatureItem] = Field(default_factory=list, max_length=12)


class ServicesContent(_Base):
    heading: Title
    subheading: Medium = ""
    items: list[ServiceItem] = Field(default_factory=list, max_length=12)


class ProductGalleryContent(_Base):
    heading: Title
    subheading: Medium = ""
    items: list[ProductItem] = Field(default_factory=list, max_length=12)


class ImageGalleryContent(_Base):
    heading: Title
    images: list[GalleryImage] = Field(default_factory=list, max_length=12)


class TestimonialsContent(_Base):
    heading: Title
    items: list[Testimonial] = Field(default_factory=list, max_length=8)


class PricingContent(_Base):
    heading: Title
    subheading: Medium = ""
    plans: list[Plan] = Field(default_factory=list, max_length=4)


class FaqContent(_Base):
    heading: Title
    items: list[FaqItem] = Field(default_factory=list, max_length=12)


class ContactContent(_Base):
    heading: Title
    text: Medium = ""
    email: Short = ""
    phone: Tiny = ""
    address: Medium = ""
    whatsapp: Tiny = ""


class CtaContent(_Base):
    heading: Title
    text: Medium = ""
    button: Link


class FooterContent(_Base):
    brand: Title
    text: Medium = ""
    links: list[Link] = Field(default_factory=list, max_length=8)


# --- Sections -----------------------------------------------------------------------------


class Style(_Base):
    background_color: Color | None = None
    text_color: Color | None = None
    padding_y: Literal["sm", "md", "lg"] = "md"
    align: Literal["left", "center"] = "left"


class _SectionBase(_Base):
    id: str = Field(pattern=r"^[a-z0-9_-]{1,40}$")
    variant: Literal["a", "b", "c"] = "a"
    style: Style = Field(default_factory=Style)


class NavbarSection(_SectionBase):
    type: Literal["navbar"] = "navbar"
    content: NavbarContent


class HeroSection(_SectionBase):
    type: Literal["hero"] = "hero"
    content: HeroContent


class AboutSection(_SectionBase):
    type: Literal["about"] = "about"
    content: AboutContent


class FeaturesSection(_SectionBase):
    type: Literal["features"] = "features"
    content: FeaturesContent


class ServicesSection(_SectionBase):
    type: Literal["services"] = "services"
    content: ServicesContent


class ProductGallerySection(_SectionBase):
    type: Literal["product_gallery"] = "product_gallery"
    content: ProductGalleryContent


class ImageGallerySection(_SectionBase):
    type: Literal["image_gallery"] = "image_gallery"
    content: ImageGalleryContent


class TestimonialsSection(_SectionBase):
    type: Literal["testimonials"] = "testimonials"
    content: TestimonialsContent


class PricingSection(_SectionBase):
    type: Literal["pricing"] = "pricing"
    content: PricingContent


class FaqSection(_SectionBase):
    type: Literal["faq"] = "faq"
    content: FaqContent


class ContactSection(_SectionBase):
    type: Literal["contact"] = "contact"
    content: ContactContent


class CtaSection(_SectionBase):
    type: Literal["cta"] = "cta"
    content: CtaContent


class FooterSection(_SectionBase):
    type: Literal["footer"] = "footer"
    content: FooterContent


Section = Annotated[
    Union[
        NavbarSection,
        HeroSection,
        AboutSection,
        FeaturesSection,
        ServicesSection,
        ProductGallerySection,
        ImageGallerySection,
        TestimonialsSection,
        PricingSection,
        FaqSection,
        ContactSection,
        CtaSection,
        FooterSection,
    ],
    Field(discriminator="type"),
]

SectionType = Literal[
    "navbar",
    "hero",
    "about",
    "features",
    "services",
    "product_gallery",
    "image_gallery",
    "testimonials",
    "pricing",
    "faq",
    "contact",
    "cta",
    "footer",
]

# Order sections appear on a page when the user picks a set without ordering them.
CANONICAL_ORDER: tuple[str, ...] = (
    "navbar",
    "hero",
    "about",
    "features",
    "services",
    "product_gallery",
    "image_gallery",
    "testimonials",
    "pricing",
    "faq",
    "cta",
    "contact",
    "footer",
)

_section_adapter: TypeAdapter[Section] = TypeAdapter(Section)


def parse_section(raw: object) -> Section:
    """Validate one section dict. Raises pydantic.ValidationError when it is not valid."""
    return _section_adapter.validate_python(raw)


# --- Site ---------------------------------------------------------------------------------


class Theme(_Base):
    primary: Color = "#6d28d9"
    background: Color = "#ffffff"
    text: Color = "#1e293b"
    font: Literal["sans", "serif", "rounded", "mono"] = "sans"


class PageBody(_Base):
    """What is stored as a page's `content`: its ordered sections."""

    sections: list[Section] = Field(default_factory=list, max_length=30)

    @model_validator(mode="after")
    def _unique_section_ids(self) -> "PageBody":
        ids = [s.id for s in self.sections]
        if len(ids) != len(set(ids)):
            raise ValueError("Section ids must be unique within a page")
        return self


class PageSpec(PageBody):
    title: Title
    slug: str = Field(pattern=r"^[a-z0-9-]{1,60}$")


class WebsiteSpec(_Base):
    theme: Theme = Field(default_factory=Theme)
    pages: list[PageSpec] = Field(min_length=1, max_length=8)

    @model_validator(mode="after")
    def _unique_slugs(self) -> "WebsiteSpec":
        slugs = [p.slug for p in self.pages]
        if len(slugs) != len(set(slugs)):
            raise ValueError("Page slugs must be unique")
        return self
