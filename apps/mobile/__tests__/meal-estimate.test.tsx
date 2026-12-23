/** The meal estimate says what it did not recognise instead of making numbers up. */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { askOracleAiFoodGuru, parsePortionCount } from "../src/services/oracleNutritionService";
import { MealEstimateCard } from "../src/components/track/MealEstimateCard";

// Signed out: the Oracle Estimate is not available, so the phone's own food list is used.
jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend({ userId: null });
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

describe("portions", () => {
  it("reads fractions, mixed numbers and grams", () => {
    expect(parsePortionCount("1/2 cup rice", "1 cup (158g)")).toBe(0.5);
    expect(parsePortionCount("1 1/2 cups rice", "1 cup (158g)")).toBe(1.5);
    expect(parsePortionCount("½ cup rice", "1 cup (158g)")).toBe(0.5);
    expect(parsePortionCount("100g egg", "1 large (50g)")).toBe(2);
    expect(parsePortionCount("3 eggs", "1 large (50g)")).toBe(3);
    expect(parsePortionCount("half a cup of rice", "1 cup (158g)")).toBe(0.5);
  });
});

describe("estimating on the phone", () => {
  it("counts what it recognises and lists the rest, with no made-up numbers", async () => {
    const result = await askOracleAiFoodGuru("2 eggs, dragonfruit smoothie");
    expect(result.items.map((i) => i.name)).toEqual(["Whole Egg"]);
    expect(result.totalCalories).toBe(144);
    expect(result.unmatched).toEqual(["dragonfruit smoothie"]);
    expect(result.guruCommentary).toMatch(/Estimated on your phone/);
  });

  it("takes the food actually named, not the first word that looks like one", async () => {
    const named = async (meal: string) => (await askOracleAiFoodGuru(meal)).items.map((i) => i.name);
    expect(await named("egg whites")).toEqual(["Liquid Egg Whites"]);
    expect(await named("1 cup brown rice")).toEqual(["Steamed Brown Rice"]);
    expect(await named("garlic rice")).toEqual(["Filipino Garlic Fried Rice"]);
    expect(await named("almond milk")).toEqual(["Unsweetened Almond Milk"]);
    // Not on the list: said so, rather than logged as something else.
    expect(await named("pineapple juice")).toEqual([]);
    expect(await named("tortang talong eggplant")).toEqual([]);
    // "boiled" is not oil.
    expect(await named("boiled saba")).toEqual(["Boiled Saba Banana"]);
  });

  it("knows common Filipino meals", async () => {
    const result = await askOracleAiFoodGuru("tapsilog, 2 pandesal and halo-halo");
    expect(result.items.map((i) => i.name)).toEqual(["Tapsilog (tapa, garlic rice, egg)", "Pandesal", "Halo-Halo"]);
    expect(result.totalCalories).toBe(590 + 180 + 380);
  });

  it("reads millilitres against the portion size", async () => {
    const result = await askOracleAiFoodGuru("480ml milk");
    expect(result.items[0]?.cal).toBe(298);
  });

  it("recognising nothing gives nothing to log, and asks for the meal by hand", async () => {
    const result = await askOracleAiFoodGuru("grandma's special stew");
    expect(result.items).toEqual([]);
    expect(result.totalCalories).toBe(0);

    const onLogManual = jest.fn();
    render(<MealEstimateCard draft={result} onLog={jest.fn()} onLogManual={onLogManual} onDiscard={jest.fn()} />);
    expect(screen.getByText(/We couldn't recognise this meal/)).toBeTruthy();
    expect(screen.queryByText("Add it manually instead")).toBeNull();

    fireEvent.changeText(screen.getByLabelText("kcal"), "450");
    fireEvent.changeText(screen.getByLabelText("Protein g"), "30");
    fireEvent.press(screen.getByText("Log this meal"));
    await waitFor(() =>
      expect(onLogManual).toHaveBeenCalledWith({
        name: "grandma's special stew",
        calories: 450,
        protein: 30,
        carbs: 0,
        fat: 0,
      }),
    );
  });
});
