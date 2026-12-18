import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { bookingInput, serviceInput, serviceUpdateInput, validateFuture } from "./salon";

export const getServices = createServerFn({ method: "GET" }).handler(async () => {
  const { createPublicClient } = await import("./salon.server");
  const { data, error } = await createPublicClient()
    .from("services")
    .select("*")
    .eq("active", true)
    .order("id");
  if (error) throw new Error("The service menu could not be loaded. Please try again.");
  return data;
});

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { page?: number }) =>
    z.object({ page: z.number().int().min(0).default(0) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: isOwner, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (roleError) throw new Error("Your account could not be loaded.");
    const {
      data: bookings,
      error,
      count,
    } = await context.supabase
      .from("bookings")
      .select("*, services(name, price, duration_minutes)", { count: "exact" })
      .order("start_time", { ascending: false })
      .order("id")
      .range(data.page * 20, data.page * 20 + 19);
    if (error) throw new Error("Appointments could not be loaded.");
    const { data: services, error: serviceError } = await context.supabase
      .from("services")
      .select("*")
      .order("id");
    if (serviceError) throw new Error("The service menu could not be loaded.");
    return { isOwner: Boolean(isOwner), bookings, count: count ?? 0, services };
  });

export const createBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => bookingInput.parse(d))
  .handler(async ({ data, context }) => {
    if (!validateFuture(data.startTime)) {
      return { ok: false, message: "Please choose a future appointment time." };
    }
    const { data: service, error: serviceError } = await context.supabase
      .from("services")
      .select("id, name, duration_minutes")
      .eq("id", data.serviceId)
      .eq("active", true)
      .single();
    if (serviceError || !service) {
      return { ok: false, message: "This service is no longer available. Please choose another." };
    }
    const { data: booking, error } = await context.supabase
      .from("bookings")
      .insert({
        service_id: service.id,
        user_id: context.userId,
        customer_name: data.customerName,
        start_time: data.startTime,
        end_time: new Date(
          new Date(data.startTime).getTime() + service.duration_minutes * 60000,
        ).toISOString(),
      })
      .select("id")
      .single();
    if (error) {
      return {
        ok: false,
        message:
          error.code === "23P01"
            ? "That time overlaps another appointment. Please choose a different time."
            : "Your appointment could not be saved. Please try again.",
      };
    }
    if (!data.trap) {
      const { notifyOwner } = await import("@lovable.dev/email-js");
      const notification = await notifyOwner(
        {
          subject: "New salon reservation",
          text: `Customer: ${data.customerName}\nService: ${service.name}\nTime: ${data.startTime}\nReservation: ${booking.id}`,
          ...(typeof context.claims["email"] === "string"
            ? { replyTo: context.claims["email"] }
            : {}),
        },
        { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `booking-${booking.id}` },
      );
      console.log("owner notification", JSON.stringify(notification));
    }
    return { ok: true, message: "Your appointment is confirmed." };
  });

export const cancelBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: deleted, error } = await context.supabase
      .from("bookings")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !deleted?.length) throw new Error("This appointment could not be cancelled.");
    return { ok: true };
  });

export const addService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => serviceInput.parse(d))
  .handler(async ({ context, data }) => {
    const { data: owner, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (roleError || !owner) throw new Error("Only the salon owner can manage services.");
    const { error } = await context.supabase.from("services").insert(data);
    if (error) throw new Error("The service could not be added.");
    return { ok: true };
  });

export const updateService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => serviceUpdateInput.parse(d))
  .handler(async ({ context, data }) => {
    const { data: owner, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (roleError || !owner) throw new Error("Only the salon owner can manage services.");
    const { id, ...fields } = data;
    const { data: updated, error } = await context.supabase
      .from("services")
      .update(fields)
      .eq("id", id)
      .select("id");
    if (error) throw new Error("The service could not be updated.");
    if (!updated?.length) throw new Error("Service not found.");
    return { ok: true };
  });

export const deleteService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.number().int().positive() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: owner, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (roleError || !owner) throw new Error("Only the salon owner can manage services.");
    const { data: deleted, error } = await context.supabase
      .from("services")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error) {
      throw new Error(
        error.code === "23503"
          ? "This service has appointments and cannot be deleted."
          : "The service could not be deleted.",
      );
    }
    if (!deleted?.length) throw new Error("Service not found.");
    return { ok: true };
  });
