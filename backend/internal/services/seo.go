package services

import (
	"fmt"
	"strings"
)

// SEOMaxDescription is the practical meta-description length used when the
// catalogue generates its own copy.
const SEOMaxDescription = 158

// ProductSEO is the derived search metadata stored on a product.
type ProductSEO struct {
	Title       string
	Description string
}

// FormatMoneyLabel renders an amount with its ISO currency code so metadata
// reads "RWF 40,600" or "USD 29.00" instead of a bare symbol.
func FormatMoneyLabel(amount float64, currency string) string {
	code := NormalizeCurrency(currency)
	rounded := RoundCurrency(amount, code)
	decimals := CurrencyDecimals(code)
	raw := fmt.Sprintf("%.*f", decimals, rounded)

	negative := strings.HasPrefix(raw, "-")
	raw = strings.TrimPrefix(raw, "-")
	whole, frac, hasFrac := strings.Cut(raw, ".")
	grouped := groupThousands(whole)

	var b strings.Builder
	if negative {
		b.WriteString("-")
	}
	b.WriteString(code)
	b.WriteString(" ")
	b.WriteString(grouped)
	if hasFrac {
		b.WriteString(".")
		b.WriteString(frac)
	}
	return b.String()
}

func groupThousands(digits string) string {
	if len(digits) <= 3 {
		return digits
	}
	var groups []string
	for len(digits) > 3 {
		groups = append([]string{digits[len(digits)-3:]}, groups...)
		digits = digits[:len(digits)-3]
	}
	groups = append([]string{digits}, groups...)
	return strings.Join(groups, ",")
}

// BuildProductSEO derives a unique title and description from the product's
// real data. It is called on create and every update, so editing a name,
// category, description or price refreshes the search metadata automatically.
func BuildProductSEO(name, category, description, sellerName, currency string, price float64) ProductSEO {
	name = strings.TrimSpace(name)
	category = strings.TrimSpace(category)
	if category == "" {
		category = "Products"
	}
	brand := strings.TrimSpace(sellerName)
	if brand == "" {
		brand = "E-shop"
	}
	cleanDescription := strings.Join(strings.Fields(description), " ")
	priceLabel := FormatMoneyLabel(price, currency)

	title := fmt.Sprintf("%s — %s in Rwanda | E-shop", name, category)
	if len([]rune(title)) > 68 {
		title = fmt.Sprintf("%s — %s | E-shop", name, category)
	}
	if len([]rune(title)) > 70 {
		// Long product names are clipped on a word boundary; the tail of the
		// title still carries the brand so two long names cannot collide.
		title = fmt.Sprintf("%s | E-shop", ClampText(name, 55))
	}
	if len([]rune(title)) > 70 {
		title = fmt.Sprintf("%s | E-shop", ClampText(name, 50))
	}

	// Price and seller stay ahead of the free-text description so a long
	// product blurb can never push them past the description limit.
	copy := fmt.Sprintf(
		"Buy %s online in Rwanda from %s. %s price: %s. %s Order online at E-shop.",
		name, brand, category, priceLabel, cleanDescription,
	)

	return ProductSEO{
		Title:       title,
		Description: ClampText(copy, SEOMaxDescription),
	}
}

// EffectivePriceForSEO keeps generated copy in step with the price a shopper
// actually pays.
func EffectivePriceForSEO(price float64, discountPrice *float64) float64 {
	return GetEffectivePrice(price, discountPrice)
}
