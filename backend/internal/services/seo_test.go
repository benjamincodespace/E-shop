package services

import (
	"strings"
	"testing"
)

func TestFormatMoneyLabel(t *testing.T) {
	cases := []struct {
		amount   float64
		currency string
		want     string
	}{
		{40600, "RWF", "RWF 40,600"},
		{29, "USD", "USD 29.00"},
		{1234567.5, "EUR", "EUR 1,234,567.50"},
	}
	for _, tc := range cases {
		if got := FormatMoneyLabel(tc.amount, tc.currency); got != tc.want {
			t.Fatalf("FormatMoneyLabel(%v, %q) = %q, want %q", tc.amount, tc.currency, got, tc.want)
		}
	}
}

func TestBuildProductSEOUsesProductData(t *testing.T) {
	seo := BuildProductSEO(
		"Thermomix Kitchen Blender",
		"Electronics",
		"Compact 1.5L blender with six stainless-steel blades.",
		"Kigali Home Store",
		"RWF",
		98500,
	)
	if !strings.Contains(seo.Title, "Thermomix Kitchen Blender") {
		t.Fatalf("title should name the product, got %q", seo.Title)
	}
	if !strings.Contains(seo.Title, "Rwanda") {
		t.Fatalf("title should target the Rwandan market, got %q", seo.Title)
	}
	if !strings.Contains(seo.Description, "RWF 98,500") {
		t.Fatalf("description should include the price, got %q", seo.Description)
	}
	if !strings.Contains(seo.Description, "Kigali Home Store") {
		t.Fatalf("description should credit the seller, got %q", seo.Description)
	}
	if len([]rune(seo.Description)) > SEOMaxDescription {
		t.Fatalf("description exceeds %d runes: %d", SEOMaxDescription, len([]rune(seo.Description)))
	}
}

func TestBuildProductSEOHandlesLongNames(t *testing.T) {
	seo := BuildProductSEO(
		"Premium Stainless Steel Insulated Water Bottle With Bamboo Lid And Strap",
		"Home & Kitchen Accessories",
		"Keeps drinks cold for 24 hours.",
		"",
		"USD",
		24.5,
	)
	if len([]rune(seo.Title)) > 75 {
		t.Fatalf("title too long: %q", seo.Title)
	}
	if !strings.Contains(seo.Title, "Premium Stainless Steel") {
		t.Fatalf("title should keep the product name, got %q", seo.Title)
	}
	if !strings.Contains(seo.Description, "E-shop") {
		t.Fatalf("missing seller fallback in %q", seo.Description)
	}
}
