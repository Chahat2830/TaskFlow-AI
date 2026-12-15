import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);

async function testConnection() {
  console.log("\nTesting Supabase connection...\n");

  const { data: auth, error: authError } =
    await supabase.auth.signInAnonymously();

  if (authError) {
    throw new Error("Authentication failed: " + authError.message);
  }

  console.log("PASS: Supabase connection");
  console.log("PASS: Anonymous authentication");

  for (const table of ["boards", "lists", "cards"]) {
    const { error } = await supabase.from(table).select("id").limit(1);

    if (error) {
      throw new Error(table + ": " + error.message);
    }

    console.log("PASS: " + table + " table");
  }

  const { data: board, error: insertError } = await supabase
    .from("boards")
    .insert({
      title: "Connection Test",
      description: "Temporary test board",
      user_id: auth.user.id,
    })
    .select()
    .single();

  if (insertError) throw insertError;

  console.log("PASS: Database insert");

  const { error: deleteError } = await supabase
    .from("boards")
    .delete()
    .eq("id", board.id);

  if (deleteError) throw deleteError;

  console.log("PASS: Database delete");

  await supabase.auth.signOut();

  console.log("\nALL DATABASE TESTS PASSED");
}

testConnection().catch((error) => {
  console.error("FAIL:", error.message);
  process.exitCode = 1;
});
