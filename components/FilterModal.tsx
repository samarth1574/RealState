import { cardShadow, useTheme } from "@/lib/theme";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { useFilterStore, PropertyType } from "@/store/filterStore";

const TYPES: { label: string; value: PropertyType }[] = [
  { label: "All", value: null },
  { label: "Apartment", value: "apartment" },
  { label: "House", value: "house" },
  { label: "Villa", value: "villa" },
  { label: "Studio", value: "studio" },
];

const BEDS = [
  { label: "Any", value: null },
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4+", value: 4 },
];

const PRICE_PRESETS = [
  { label: "Under ₹50L", min: null, max: 5000000 },
  { label: "₹50L – ₹1Cr", min: 5000000, max: 10000000 },
  { label: "₹1Cr – ₹2Cr", min: 10000000, max: 20000000 },
  { label: "Above ₹2Cr", min: 20000000, max: null },
];

const chip = (active: boolean) =>
  `px-4 py-2 rounded-full border ${
    active ? "bg-brand border-brand" : "bg-surface border-line"
  }`;

const chipText = (active: boolean) =>
  `text-sm font-semibold ${active ? "text-brand-on" : "text-content-muted"}`;

/**
 * Self-contained filter sheet.
 *
 * Takes no props: visibility comes from the same store as the filter values, so
 * any screen can open it with `openFilterModal()` without threading callbacks.
 */
export default function FilterModal() {
  const { colors } = useTheme();
  const {
    type,
    bedrooms,
    minPrice,
    maxPrice,
    setType,
    setBedrooms,
    setMinPrice,
    setMaxPrice,
    resetFilters,
    isFilterModalOpen,
    closeFilterModal,
  } = useFilterStore();

  const visible = isFilterModalOpen;
  const onClose = closeFilterModal;

  const [localMin, setLocalMin] = useState(minPrice ? String(minPrice) : "");
  const [localMax, setLocalMax] = useState(maxPrice ? String(maxPrice) : "");

  const activeCount = [type, bedrooms, minPrice, maxPrice].filter(
    (v) => v !== null
  ).length;

  const handleApply = () => {
    setMinPrice(localMin ? Number(localMin) : null);
    setMaxPrice(localMax ? Number(localMax) : null);
    onClose();
  };

  const handleReset = () => {
    setLocalMin("");
    setLocalMax("");
    resetFilters();
    onClose();
  };

  const shadow = cardShadow(colors, 1);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-canvas">
        {/* Header */}
        <View className="flex-row items-center justify-between px-5 pt-6 pb-4 bg-surface border-b border-line">
          <TouchableOpacity onPress={onClose} className="p-1">
            <Ionicons name="close" size={22} color={colors.content} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-content">Filters</Text>
          <TouchableOpacity onPress={handleReset}>
            <Text className="text-brand font-semibold text-sm">Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Property Type */}
          <Text className="text-base font-bold text-content mb-3">
            Property Type
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {TYPES.map((item) => (
              <TouchableOpacity
                key={String(item.value)}
                onPress={() => setType(item.value)}
                className={chip(type === item.value)}
                style={shadow}
              >
                <Text className={chipText(type === item.value)}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Bedrooms */}
          <Text className="text-base font-bold text-content mb-3">
            Bedrooms
          </Text>
          <View className="flex-row gap-2 mb-6">
            {BEDS.map((item) => (
              <TouchableOpacity
                key={String(item.value)}
                onPress={() => setBedrooms(item.value)}
                className={`flex-1 items-center py-3 rounded-2xl border ${
                  bedrooms === item.value
                    ? "bg-brand border-brand"
                    : "bg-surface border-line"
                }`}
                style={shadow}
              >
                <Text
                  className={`text-sm font-bold ${
                    bedrooms === item.value ? "text-brand-on" : "text-content-muted"
                  }`}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Price Range */}
          <Text className="text-base font-bold text-content mb-3">
            Price Range (₹)
          </Text>
          <View className="flex-row gap-3 mb-3">
            {[
              {
                label: "Min Price",
                value: localMin,
                onChange: setLocalMin,
                placeholder: "0",
              },
              {
                label: "Max Price",
                value: localMax,
                onChange: setLocalMax,
                placeholder: "Any",
              },
            ].map(({ label, value, onChange, placeholder }) => (
              <View key={label} className="flex-1">
                <Text className="text-xs text-content-muted mb-1.5 font-medium">
                  {label}
                </Text>
                <View
                  className="flex-row items-center bg-surface rounded-2xl px-3 border border-line"
                  style={shadow}
                >
                  <Text className="text-content-muted text-sm mr-1">₹</Text>
                  <TextInput
                    className="flex-1 py-3 text-content"
                    placeholder={placeholder}
                    placeholderTextColor={colors.contentMuted}
                    keyboardType="numeric"
                    value={value}
                    onChangeText={onChange}
                  />
                </View>
              </View>
            ))}
          </View>

          {/* Price Presets */}
          <View className="flex-row flex-wrap gap-2">
            {PRICE_PRESETS.map((p) => {
              const active = minPrice === p.min && maxPrice === p.max;
              return (
                <TouchableOpacity
                  key={p.label}
                  onPress={() => {
                    setLocalMin(p.min ? String(p.min) : "");
                    setLocalMax(p.max ? String(p.max) : "");
                    setMinPrice(p.min);
                    setMaxPrice(p.max);
                  }}
                  className={`px-3 py-1.5 rounded-full border ${
                    active
                      ? "bg-brand-subtle border-brand"
                      : "bg-surface border-line"
                  }`}
                >
                  <Text
                    className={`text-xs font-medium ${
                      active ? "text-brand" : "text-content-muted"
                    }`}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Apply Button */}
        <View className="px-5 pb-8 pt-4 bg-surface border-t border-line">
          <TouchableOpacity
            onPress={handleApply}
            className="bg-brand rounded-2xl py-4 items-center"
            style={{
              shadowColor: colors.brand,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <Text className="text-brand-on font-bold text-base">
              Apply Filters{activeCount > 0 ? ` (${activeCount})` : ""}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
