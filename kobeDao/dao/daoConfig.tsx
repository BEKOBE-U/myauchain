// src/dao/daoConfig.ts

export const daoConfig = {
  /**
   * =================================================
   * Global DAO（全体DAO）
   * =================================================
   */

  // platform モジュールが入っている package
  // platform::create_global_proposal
  // platform::vote_global
  // platform::record_global_action
  // platform::airdrop_global_votes
  govPkgId:
    '0xac4c7ee04a10ddcf7ee20116353ecb5cb5aa71bc813730d631e841fd69b8ff7c',

  // GlobalGovState（shared）
  globalGovStateId:
    '0x239c8b8fc398d6a6bcc0fd3120b836ad726c78c4c9f6616880ac2da0ed284e03',

  /**
   * =================================================
   * Region DAO（地方DAO）
   * =================================================
   */

  // region_dao モジュールが入っている package
  // region_dao::create_local_proposal
  // region_dao::vote_local
  // region_dao::record_action
  // region_dao::airdrop_local_votes
  platformPkgId:
    '0xac4c7ee04a10ddcf7ee20116353ecb5cb5aa71bc813730d631e841fd69b8ff7c',

  // Region 1 の RegionDaoState（shared）
  regionDaoStateId:
    '0xdc4aa28ae9b9ded992485e6790c8d9767a5116bbce5c6bf0fc2cf14faaee3fa9',

  /**
   * =================================================
   * 以下は UI では直接使っていないが、
   * スクリプト / 管理画面 / 将来拡張でほぼ確実に使う
   * =================================================
   */

  // PlatformAdminCap（事業主が保持）
  // platform::register_region
  // platform::create_global_gov_state
  platformAdminCapId:
    '0xe7e64da30984f94bfac8bb216c28b4037bcb34ef791cacba30ee2bfec8084a69',

  // GlobalDaoState（shared）
  // region 一覧・ID 管理用
  globalDaoStateId:
    '0x183c21e9e89a0920e543b8e6a97084a0cb0555c608d68d572be42d72b608aa07',

  // RegionAdminCap（事業主・デモ用）
  regionAdminCapId:
    '0xc647a7af35e3f3fe08a1e652114eb0719adf63e39d9f48b7d7f75c5a8c58401b',

  // RegionIssuerCap（自治体が保持）
  regionIssuerCapId:
    '0x665b5167a9bf86caf93165aae27480a6e6c1c87504c40459fca85eec115164a3',

  /**
   * =================================================
   * Demo User（参考）
   * =================================================
   */
  demoUser: {
    address:
      '0xdf9e4759df73541d2fdc8d9fe5e862aebd0947c2d5a29d921141b8f73be9713a',

    residentPassId:
      '0x571161758b61acc2989118c1f4c7a0e5f347437d13b58cfd985c0e64a070f327',
  },
} as const;
