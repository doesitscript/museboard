# Runtime report and developer examples

The product now reports **one configured acquisition runtime row**, its verified
package version (or Unverified), acquisition readiness, and lightweight sample
build status. OpenMuse is independent of the vendor SDK: the selected sample
release is explicitly developer context, not the running acquisition version.
Readiness does not imply a live connection or validated signal quality.

The five historical SDK rows and Prepare selected / Build selected buttons have
been removed from this section. They repeated one vendor example across releases
and were lab compatibility tooling, not five useful product capabilities.
Historical build results remain readable diagnostic history; future build-system
expansion is not planned.

Developers can still prepare or build an original example through the existing
CLI in [LABS](LABS.md); [lab sources](../lab/README.md) and the acceptance matrix
are preserved. [Product direction](PRODUCT-DIRECTION.md) and [proposals](../proposal.markdown)
prioritize useful acquisition, replay and analysis workflows instead.
